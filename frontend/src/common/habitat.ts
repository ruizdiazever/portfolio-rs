import { createDecipheriv, createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { BlockList, isIP } from "node:net";
import { gunzipSync } from "node:zlib";
import { HABITAT_FILE, HABITAT_KEY, HABITAT_PIN } from "astro:env/server";

/**
 * The gate of the private Habitat page. The repository and the images are
 * public, so the page only exists here encrypted: without HABITAT_KEY and
 * HABITAT_PIN in the server environment there is nothing to serve, and every
 * Habitat route answers 404.
 */

export const SESSION_COOKIE = "__Host-habitat";
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

const WINDOW_MS = 15 * 60 * 1000;
/** A PIN is short, so guesses from many addresses share one allowance too. */
const MAX_FAILURES = { address: 5, total: 20 };

const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8",
  glb: "model/gltf-binary",
  woff2: "font/woff2",
};

interface Config {
  pin: string;
  key: Buffer;
}

function readConfig(): Config | null {
  if (!HABITAT_PIN && !HABITAT_KEY) return null;
  const key = Buffer.from(HABITAT_KEY ?? "", "base64url");
  if (key.length !== 32 || !/^\d{6,12}$/.test(HABITAT_PIN ?? "")) {
    console.error("habitat: HABITAT_PIN needs 6 to 12 digits and HABITAT_KEY 32 bytes. The page stays off.");
    return null;
  }
  return { pin: HABITAT_PIN as string, key };
}

const config = readConfig();

function mac(settings: Config, value: string): Buffer {
  return createHmac("sha256", settings.key).update(value).digest();
}

type Bundle = Map<string, Buffer>;
let bundle: Promise<Bundle | null> | undefined;

async function openBundle({ key }: Config): Promise<Bundle | null> {
  try {
    const text = HABITAT_FILE
      ? await readFile(HABITAT_FILE, "utf8")
      : (await import("$lib/assets/habitat/habitat.sealed?raw")).default;
    const sealed = Buffer.from(text, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key, sealed.subarray(0, 12));
    decipher.setAAD(Buffer.from("habitat-1"));
    decipher.setAuthTag(sealed.subarray(12, 28));
    const plain = Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]);
    const files = JSON.parse(gunzipSync(plain).toString("utf8")) as Record<string, string>;
    return new Map(
      Object.entries(files).map(([name, data]) => [name, Buffer.from(data, "base64")]),
    );
  } catch {
    console.error("habitat: HABITAT_KEY does not open the sealed page. The page stays off.");
    return null;
  }
}

/** Whether the page can be served at all. */
export async function habitatReady(): Promise<boolean> {
  if (!config) return false;
  bundle ??= openBundle(config);
  return (await bundle) !== null;
}

/** The PIN is part of the signature, so changing it closes every session. */
function sessionMac(settings: Config, expires: string): Buffer {
  return mac(settings, `session:${settings.pin}:${expires}`);
}

export function createSession(now = Date.now()): string {
  if (!config) throw new Error("habitat is off");
  const expires = String(Math.floor(now / 1000) + SESSION_SECONDS);
  return `${expires}.${sessionMac(config, expires).toString("base64url")}`;
}

export function hasSession(value: string | undefined, now = Date.now()): boolean {
  const [expires, signature] = value?.split(".") ?? [];
  if (!config || !expires || !signature || !/^\d{1,12}$/.test(expires)) return false;
  const given = Buffer.from(signature, "base64url");
  const expected = sessionMac(config, expires);
  return (
    given.length === expected.length &&
    timingSafeEqual(given, expected) &&
    Number(expires) * 1000 > now
  );
}

let windowStarted = 0;
let failures = new Map<string, number>();
let totalFailures = 0;

export type PinResult = "open" | "wrong" | "limited";

/**
 * The site runs as one process, so the counters live in memory. Addresses are
 * kept as keyed hashes and dropped with the window.
 */
export function checkPin(pin: unknown, address: string, now = Date.now()): PinResult {
  if (!config) return "wrong";
  if (now - windowStarted >= WINDOW_MS) {
    windowStarted = now;
    failures = new Map();
    totalFailures = 0;
  }
  const who = mac(config, `address:${address}`).toString("base64url");
  const failed = failures.get(who) ?? 0;
  if (failed >= MAX_FAILURES.address || totalFailures >= MAX_FAILURES.total) return "limited";

  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (typeof pin === "string" && timingSafeEqual(digest(pin), digest(config.pin))) {
    failures.delete(who);
    return "open";
  }
  failures.set(who, failed + 1);
  totalFailures += 1;
  return "wrong";
}

const privateNetworks = new BlockList();
privateNetworks.addSubnet("127.0.0.0", 8);
privateNetworks.addSubnet("10.0.0.0", 8);
privateNetworks.addSubnet("172.16.0.0", 12);
privateNetworks.addSubnet("192.168.0.0", 16);
privateNetworks.addAddress("::1", "ipv6");

function isPrivate(address: string): boolean {
  const version = isIP(address);
  return version !== 0 && privateNetworks.check(address, version === 6 ? "ipv6" : "ipv4");
}

/** The same rule as the API: only our own proxy may name the client. */
export function clientAddress(peer: string, forwardedFor: string | null): string {
  const direct = peer.replace(/^::ffff:/, "");
  if (!isPrivate(direct)) return direct;
  const chain = (forwardedFor ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value) => isIP(value) !== 0);
  return chain.findLast((value) => !isPrivate(value)) ?? chain.at(-1) ?? direct;
}

export const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

/** One file of the page. Call it only after `hasSession`. */
export async function habitatFile(name: string, request: Request): Promise<Response | null> {
  if (!(await habitatReady())) return null;
  const packed = (await bundle)?.get(name);
  const type = TYPES[name.split(".").pop() ?? ""];
  if (!packed || !type) return null;

  const headers = new Headers({ ...PRIVATE_HEADERS, "Content-Type": type, Vary: "Accept-Encoding" });
  // The middleware reads HTML as text, so only the other files travel packed.
  const gzip = !type.startsWith("text/html") && /\bgzip\b/.test(request.headers.get("accept-encoding") ?? "");
  if (gzip) headers.set("Content-Encoding", "gzip");
  return new Response(new Uint8Array(gzip ? packed : gunzipSync(packed)), { headers });
}
