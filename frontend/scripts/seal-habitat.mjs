/**
 * Seals the private Habitat page into one encrypted file.
 *
 * This repository and its images are public, so the page, its figures and its
 * 3D model can only be committed encrypted. The key lives in the server
 * environment and is never derived from the PIN: a PIN is short enough to guess
 * offline against a public file.
 *
 *   HABITAT_KEY=<base64url, 32 bytes> node scripts/seal-habitat.mjs <folder> [output]
 */
import { createCipheriv, randomBytes } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const VERSION = "habitat-1";

/** Layout before base64: 12 bytes of nonce, 16 of tag, then the ciphertext. */
function seal(files, key) {
  const plain = Object.fromEntries(
    Object.entries(files).map(([name, data]) => [
      name,
      gzipSync(data, { level: 9 }).toString("base64"),
    ]),
  );
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(VERSION));
  const body = Buffer.concat([
    cipher.update(gzipSync(JSON.stringify(plain), { level: 9 })),
    cipher.final(),
  ]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]).toString("base64");
}

const folder = process.argv[2];
const key = Buffer.from(process.env.HABITAT_KEY ?? "", "base64url");
if (!folder || key.length !== 32) {
  console.error("usage: HABITAT_KEY=<base64url, 32 bytes> node scripts/seal-habitat.mjs <folder> [output]");
  process.exit(1);
}
const files = {};
for (const name of await readdir(folder)) files[name] = await readFile(join(folder, name));
if (!files["index.html"]) {
  console.error(`${folder} has no index.html`);
  process.exit(1);
}
const out =
  process.argv[3] ?? new URL("../src/assets/habitat/habitat.sealed", import.meta.url);
await writeFile(out, seal(files, key));
console.log(`sealed ${Object.keys(files).length} files`);
