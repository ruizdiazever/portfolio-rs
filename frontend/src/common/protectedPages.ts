import { createDecipheriv, createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BlockList, isIP } from "node:net";
import { gunzipSync } from "node:zlib";
import { PROTECTED_DIR, PROTECTED_KEY, PROTECTED_PIN } from "astro:env/server";
import { PIN_LENGTH } from "./pin";

/**
 * The gate of the protected pages, /{en,zh}/private/<name>. One PIN opens all
 * of them. The repository and the images are public, so each page only exists
 * here encrypted, as src/assets/protected/<name>.sealed. The server reads them
 * from disk, because megabytes of text do not belong in its code. Without
 * PROTECTED_KEY and PROTECTED_PIN in the server environment there is nothing to
 * serve, and every protected route answers 404.
 */

export const SESSION_COOKIE = "__Host-protected";
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

const WINDOW_MS = 15 * 60 * 1000;
/** A PIN is short, so guesses from many addresses share one allowance too. */
const MAX_FAILURES = { address: 5, total: 20 };

const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8",
  glb: "model/gltf-binary",
  webp: "image/webp",
  woff2: "font/woff2",
};

interface Config {
  pin: string;
  key: Buffer;
}

function readConfig(): Config | null {
  if (!PROTECTED_PIN && !PROTECTED_KEY) return null;
  const key = Buffer.from(PROTECTED_KEY ?? "", "base64url");
  if (key.length !== 32 || !new RegExp(`^\\d{${PIN_LENGTH}}$`).test(PROTECTED_PIN ?? "")) {
    console.error(`protected pages: PROTECTED_PIN needs ${PIN_LENGTH} digits and PROTECTED_KEY 32 bytes. They stay off.`);
    return null;
  }
  return { pin: PROTECTED_PIN as string, key };
}

const config = readConfig();

function mac(settings: Config, value: string): Buffer {
  return createHmac("sha256", settings.key).update(value).digest();
}

type Bundle = Map<string, Buffer>;
/** The pages opened last. The server has little memory and a page can weigh several megabytes. */
const MAX_OPEN = 4;
const bundles = new Map<string, Promise<Bundle | null>>();
/** Opening a page takes several times its size for a moment, so they open one by one. */
let lastOpening: Promise<unknown> = Promise.resolve();

async function readSealed(page: string): Promise<string | null> {
  if (!/^[a-z0-9-]{1,64}$/.test(page)) return null;
  return readFile(join(PROTECTED_DIR, `${page}.sealed`), "utf8").catch(() => null);
}

function openBundle(settings: Config, page: string): Promise<Bundle | null> {
  const opening = lastOpening.then(() => unseal(settings, page));
  lastOpening = opening;
  return opening;
}

async function unseal({ key }: Config, page: string): Promise<Bundle | null> {
  const text = await readSealed(page);
  if (text === null) return null;
  try {
    const sealed = Buffer.from(text, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key, sealed.subarray(0, 12));
    decipher.setAAD(Buffer.from(`page-1:${page}`));
    decipher.setAuthTag(sealed.subarray(12, 28));
    const plain = Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]);
    const files = JSON.parse(gunzipSync(plain).toString("utf8")) as Record<string, string>;
    return new Map(
      Object.entries(files).map(([name, data]) => [name, Buffer.from(data, "base64")]),
    );
  } catch {
    console.error(`protected pages: PROTECTED_KEY does not open "${page}". It stays off.`);
    return null;
  }
}

/** The gate only answers when the server has both settings. */
export const protectedPagesOn = config !== null;

async function getBundle(page: string): Promise<Bundle | null> {
  if (!config) return null;
  const opening = bundles.get(page) ?? openBundle(config, page);
  bundles.delete(page);
  bundles.set(page, opening);
  // Any address can be asked for, so only real pages are remembered.
  if ((await opening) === null) bundles.delete(page);
  else if (bundles.size > MAX_OPEN) bundles.delete(bundles.keys().next().value as string);
  return opening;
}

/** Whether a page exists and can be served. */
export async function hasPage(page: string): Promise<boolean> {
  return (await getBundle(page)) !== null;
}

/** The PIN is part of the signature, so changing it closes every session. */
function sessionMac(settings: Config, expires: string): Buffer {
  return mac(settings, `session:${settings.pin}:${expires}`);
}

export function createSession(now = Date.now()): string {
  if (!config) throw new Error("protected pages are off");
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

/** The content of a page, to put inside the site's layout. Call it only after `hasSession`. */
export async function protectedContent(page: string): Promise<string | null> {
  const packed = (await getBundle(page))?.get("index.html");
  return packed ? gunzipSync(packed).toString("utf8") : null;
}

/** One file of a page. Call it only after `hasSession`. */
export async function protectedFile(
  page: string,
  name: string,
  request: Request,
): Promise<Response | null> {
  const packed = (await getBundle(page))?.get(name);
  const type = TYPES[name.split(".").pop() ?? ""];
  if (!packed || !type) return null;

  const headers = new Headers({ ...PRIVATE_HEADERS, "Content-Type": type, Vary: "Accept-Encoding" });
  // The middleware reads HTML as text, so only the other files travel packed.
  const gzip = !type.startsWith("text/html") && /\bgzip\b/.test(request.headers.get("accept-encoding") ?? "");
  if (gzip) headers.set("Content-Encoding", "gzip");
  return new Response(new Uint8Array(gzip ? packed : gunzipSync(packed)), { headers });
}
