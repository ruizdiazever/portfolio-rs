import { expect, test, type APIRequestContext } from "@playwright/test";

/**
 * The protected pages: nothing about them leaves the server before the PIN. The
 * server under test opens the stand-in from e2e/fixtures, not the real pages.
 */

const PIN = "246813";
const SECRET = /Sealed fixture|123456/;
const FILES = ["index.html", "app.js", "house.glb", "systems.json"];

/** Attempts are counted per address, so every test comes from its own. */
let last = 0;
const newAddress = () => `203.0.${test.info().workerIndex % 250}.${(last += 1) % 250}`;

const unlock = (request: APIRequestContext, pin: unknown, address: string) =>
  request.post("/en/private/unlock", { data: { pin }, headers: { "X-Forwarded-For": address } });

test.describe("protected pages", () => {
  test("sends nothing private without a session", async ({ request }) => {
    for (const lang of ["en", "zh"]) {
      const page = await request.get(`/${lang}/private/sample`);
      expect(page.status()).toBe(200);
      expect(page.headers()["cache-control"]).toContain("no-store");
      expect(page.headers()["x-robots-tag"]).toContain("noindex");
      const html = await page.text();
      expect(html).not.toMatch(SECRET);
      expect(html).toContain('name="robots" content="noindex, nofollow"');

      for (const file of FILES) {
        const response = await request.get(`/${lang}/private/sample/${file}`);
        expect(response.status(), file).toBe(404);
        expect(await response.text()).not.toMatch(SECRET);
      }
    }
    const markdown = await request.get("/en/private/sample", { headers: { Accept: "text/markdown" } });
    expect(await markdown.text()).not.toMatch(SECRET);
  });

  test("takes six digits and nothing else", async ({ page }) => {
    await page.setExtraHTTPHeaders({ "X-Forwarded-For": newAddress() });
    const sent: unknown[] = [];
    await page.route("**/private/unlock", (route) => {
      sent.push(route.request().postDataJSON());
      return route.fulfill({ status: 429, json: { open: false } });
    });
    await page.goto("/en/private/sample");
    const field = page.getByLabel("PIN");
    await expect(field).toBeFocused();
    await expect(page.locator("[data-slot=input-otp-slot]")).toHaveCount(6);

    await page.keyboard.type("1a2-3");
    await expect(field).toHaveValue("123");
    await field.press("Enter");
    await expect(page.getByText("The PIN has 6 digits")).toBeVisible();
    expect(sent).toEqual([]);

    await field.fill("");
    await field.evaluate((input) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", " 987-654 ");
      input.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }));
    });
    await expect(page.getByText("Too many attempts")).toBeVisible();
    await expect(field).toHaveValue("987654");
    expect(sent).toEqual([{ pin: "987654" }]);

    await page.getByRole("button", { name: "Open", exact: true }).click();
    await expect.poll(() => sent.length).toBe(2);
    // The message outlives the input events the component repeats.
    await page.waitForTimeout(150);
    await expect(page.getByText("Too many attempts")).toBeVisible();
  });

  test("rejects a forged session", async ({ request }) => {
    const future = Math.floor(Date.now() / 1000) + 3_600;
    for (const value of [`${future}.`, `${future}.${"A".repeat(43)}`, "true", `${future}`]) {
      const response = await request.get("/en/private/sample/app.js", {
        headers: { Cookie: `__Host-protected=${value}` },
      });
      expect(response.status(), value).toBe(404);
    }
  });

  test("opens with the PIN and stays open", async ({ page }) => {
    await page.setExtraHTTPHeaders({ "X-Forwarded-For": newAddress() });
    await page.goto("/en/private/sample");
    const field = page.getByLabel("PIN");
    await field.fill("000000");
    await expect(page.getByText("That PIN is not right")).toBeVisible();
    await expect(field).toHaveAttribute("aria-invalid", "true");

    await expect(field).toHaveValue("");
    await expect(field).toBeFocused();

    // The sixth digit sends it, without a button.
    await page.keyboard.type(PIN);
    await expect(page.getByRole("heading", { name: "Sealed fixture" })).toBeVisible();
    await expect(page.locator("body")).toHaveAttribute("data-ran", "yes");
    // The page keeps the header and footer of the site, as wide as its content.
    const widths = await page.evaluate(() =>
      [".site-header-inner", "main", ".site-footer-inner"].map(
        (selector) => document.querySelector(selector)?.getBoundingClientRect().width,
      ),
    );
    expect(new Set(widths).size).toBe(1);

    const response = await page.goto("/zh/private/sample");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { name: "Sealed fixture" })).toBeVisible();

    const cookie = (await page.context().cookies()).find(({ name }) => name === "__Host-protected");
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
    expect(cookie?.value).not.toContain(PIN);
  });

  test("stops guesses from one address, even with the right PIN", async ({ request }) => {
    const address = newAddress();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await unlock(request, "000000", address)).status()).toBe(401);
    }
    expect((await unlock(request, PIN, address)).status()).toBe(429);
    // The proxy appends the real address last, so a made up first entry is no way out.
    expect((await unlock(request, PIN, `198.51.100.1, ${address}`)).status()).toBe(429);
  });

  test("answers 404 for a page that does not exist", async ({ request }) => {
    for (const name of ["nothing", "..%2Fsample", "sample.sealed"]) {
      expect((await request.get(`/en/private/${name}`)).status(), name).toBe(404);
    }
  });

  test("is not advertised", async ({ request }) => {
    for (const path of ["/sitemap.xml", "/robots.txt", "/llms.txt", "/agent.md", "/agent.json", "/AGENTS.md", "/en"]) {
      expect((await (await request.get(path)).text()).toLowerCase(), path).not.toMatch(/habitat|\/private\//);
    }
  });
});
