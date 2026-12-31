/**
 * Seals a protected page into src/assets/protected/<name>.sealed.
 *
 * The folder holds index.html and its files. index.html is only the content of
 * the page (its style, markup and script): the site adds its own header and
 * footer. The page is served at /en/private/<name> and its files at /en/private/<name>/<file>.
 *
 * This repository and its images are public, so a protected page can
 * only be committed encrypted. The key lives in the server
 * environment and is never derived from the PIN: a PIN is short enough to guess
 * offline against a public file.
 *
 *   PROTECTED_KEY=<base64url, 32 bytes> node scripts/seal-page.mjs <name> <folder> [output folder]
 */
import { createCipheriv, randomBytes } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

/** Layout before base64: 12 bytes of nonce, 16 of tag, then the ciphertext. */
function seal(name, files, key) {
  const plain = Object.fromEntries(
    Object.entries(files).map(([name, data]) => [
      name,
      gzipSync(data, { level: 9 }).toString("base64"),
    ]),
  );
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(`page-1:${name}`));
  const body = Buffer.concat([
    cipher.update(gzipSync(JSON.stringify(plain), { level: 9 })),
    cipher.final(),
  ]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]).toString("base64");
}

const [name, folder, output] = process.argv.slice(2);
const key = Buffer.from(process.env.PROTECTED_KEY ?? "", "base64url");
if (!/^[a-z0-9-]{1,64}$/.test(name ?? "") || !folder || key.length !== 32) {
  console.error("usage: PROTECTED_KEY=<base64url, 32 bytes> node scripts/seal-page.mjs <name> <folder> [output folder]");
  process.exit(1);
}
const files = {};
for (const file of await readdir(folder)) files[file] = await readFile(join(folder, file));
if (!files["index.html"]) {
  console.error(`${folder} has no index.html`);
  process.exit(1);
}
const target = output ?? fileURLToPath(new URL("../src/assets/protected", import.meta.url));
await writeFile(join(target, `${name}.sealed`), seal(name, files, key));
console.log(`sealed ${Object.keys(files).length} files`);
