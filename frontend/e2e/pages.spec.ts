import { expect, test, type Page } from "@playwright/test";

const pages: Array<{
  path: string;
  heading?: string;
  text?: string;
}> = [
  { path: "/en/sections/about", heading: "About" },
  { path: "/en/sections/library", heading: "Library" },
  { path: "/en/sections/contact", heading: "Contact", text: "Have a systems problem" },
  { path: "/zh/sections/about", heading: "关于" },
  { path: "/zh/sections/library", heading: "收藏" },
  { path: "/zh/sections/contact", heading: "联系" },
  { path: "/en/sections/cv", heading: "CV" },
  { path: "/en/blog/articles", heading: "Writing" },
  { path: "/zh/blog/articles", heading: "写作" },
  { path: "/en/blog/hardware/minisforum-ms-01", heading: "Updating the MS-01 BIOS" },
  { path: "/en/blog/organizations-using-rust", heading: "Organizations using Rust" },
  { path: "/en/blog/portfolio-wasm", heading: "Building a Rust/WASM portfolio" },
  { path: "/en/projects/berli-system", heading: "BERLi" },
  { path: "/en/projects/raau-design", heading: "RAAU Design" },
  { path: "/zh/projects/berli-system", heading: "BERLi" },
];

test("the old books URL redirects to the library", async ({
  page,
  request,
}) => {
  const response = await request.get("/en/sections/books?filter=comic", {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(301);
  expect(response.headers()["location"]).toBe(
    "/en/sections/library?filter=comic",
  );

  await page.goto("/en/sections/books?filter=comic");
  await expect(page).toHaveURL(/\/en\/sections\/library\?filter=comic$/);
  await expect(page.locator("h1")).toHaveText("Library");
});

test("the retired Picu page redirects to the selected work", async ({
  page,
  request,
}) => {
  for (const locale of ["en", "zh"]) {
    const response = await request.get(`/${locale}/projects/picu-iot`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(301);
    expect(response.headers()["location"]).toBe(`/${locale}#work`);
  }

  await page.goto("/en");
  await expect(page.locator("#work article h3")).toHaveText([
    /BERLi/,
    /RAAU Design/,
  ]);
});

test("the RAAU page shows its captures", async ({ page }) => {
  await page.goto("/en/projects/raau-design");
  for (const name of [/RAAU home page/, /RAAU product page/]) {
    const image = page.getByAltText(name);
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
});

test("top-level section pages share one page header", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const sectionPages = [
    ["/en/sections/about", "About"],
    ["/en/sections/contact", "Contact"],
    ["/en/sections/cv", "CV"],
    ["/en/sections/privacy", "Privacy"],
    ["/en/sections/library", "Library"],
    ["/en/blog/articles", "Writing"],
  ] as const;

  const tops: number[] = [];
  for (const [path, title] of sectionPages) {
    await page.goto(path);
    const header = page.locator("[data-page-header]");
    await expect(header).toHaveCount(1);
    const heading = header.locator("[data-page-title]");
    await expect(heading).toHaveCount(1);
    await expect(heading).toHaveText(title);
    await expect(heading).toHaveCSS("font-size", "36px");
    await expect(heading).toHaveCSS("text-align", "start");
    const lead = header.locator("[data-page-lead]");
    await expect(lead).toHaveCount(1);
    await expect(lead).toHaveCSS("font-size", "18px");
    const box = await heading.boundingBox();
    expect(box).not.toBeNull();
    tops.push(Math.round(box!.y));
  }

  expect(new Set(tops).size, `header tops: ${tops.join(", ")}`).toBe(1);
});

test.describe("pages", () => {
  for (const { path, heading, text } of pages) {
    test(`${path} renders`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status(), `status for ${path}`).toBe(200);

      if (heading) {
        await expect(
          page.getByRole("heading", { name: heading, exact: true }).first(),
        ).toBeVisible();
      }
      if (text) {
        await expect(page.getByText(text, { exact: false }).first()).toBeVisible();
      }
    });
  }

  test("unknown route renders the 404 page", async ({ page }) => {
    const response = await page.goto("/en/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  });
});

test.describe("organizations table", () => {
  test("paginates and filters", async ({ page }) => {
    await page.goto("/en/blog/organizations-using-rust");

    await expect(page.getByText("Page 1 of 3")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("cell", { name: "AWS", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText("Page 2 of 3")).toBeVisible();

    await page.getByPlaceholder("Filter by name…").fill("Google");
    await expect(page.getByText("Page 1 of 1")).toBeVisible();
    await expect(page.getByRole("cell", { name: "Google", exact: true })).toBeVisible();
  });

  test("sorts and hides columns", async ({ page }) => {
    await page.goto("/en/blog/organizations-using-rust");
    await expect(page.getByText("Page 1 of 3")).toBeVisible({ timeout: 15_000 });

    const table = page.getByRole("table").filter({
      has: page.getByRole("columnheader", { name: "Founded" }),
    });
    const founded = async () =>
      (await table.locator("tbody tr td:nth-child(2)").allInnerTexts()).map(Number);
    const sortFounded = async (order: "Asc" | "Desc") => {
      await table.getByRole("button", { name: "Founded" }).click();
      await page.getByRole("menuitem", { name: order }).click();
    };

    await sortFounded("Asc");
    await expect
      .poll(async () => {
        const years = await founded();
        return years.length === 20 && years.every((year, i) => i === 0 || years[i - 1] <= year);
      })
      .toBe(true);

    await sortFounded("Desc");
    await expect
      .poll(async () => {
        const years = await founded();
        return years.length === 20 && years.every((year, i) => i === 0 || years[i - 1] >= year);
      })
      .toBe(true);

    await table.getByRole("button", { name: "Founded" }).click();
    await page.getByRole("menuitem", { name: "Hide" }).click();
    await expect(page.getByRole("columnheader", { name: "Founded" })).toHaveCount(0);
  });
});

async function openFeedbackDialog(page: Page) {
  await expect(async () => {
    await page.getByRole("button", { name: "Love" }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

test("the 404 page keeps the language", async ({
  page,
}) => {
  await page.goto("/zh/this-page-does-not-exist");
  await expect(page.getByRole("link", { name: "回到首页" })).toHaveAttribute(
    "href",
    "/zh",
  );
});

test("the 404 board plays Snake from the keyboard and stops", async ({ page }) => {
  await page.goto("/en/this-page-does-not-exist");
  await expect(
    page.getByRole("img", { name: "A contribution graph that spells 404" }),
  ).toBeVisible();

  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: "Play Snake" })).toBeVisible();

  await page.getByRole("button", { name: "Play Snake" }).click();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("[data-count]")).not.toHaveText("0");

  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Play Snake" })).toBeVisible();
  await expect(page.locator("[data-score]")).toBeHidden();
});

test.describe("articles exist in English only", () => {
  test("the old Chinese addresses redirect", async ({ request }) => {
    for (const path of [
      "/blog/portfolio-wasm",
      "/blog/organizations-using-rust",
      "/blog/hardware/minisforum-ms-01",
      "/feed.xml",
      "/feed.json",
    ]) {
      const response = await request.get(`/zh${path}`, { maxRedirects: 0 });
      expect(response.status(), path).toBe(301);
      expect(response.headers()["location"], path).toBe(`/en${path}`);
    }
  });

  test("the Chinese index links to the English articles", async ({ page }) => {
    await page.goto("/zh/blog/articles");
    const link = page.getByRole("link", { name: "Building a Rust/WASM portfolio" });
    await expect(link).toHaveAttribute("href", "/en/blog/portfolio-wasm");
    await expect(page.locator('a[href^="/zh/blog/"]:not([href="/zh/blog/articles"])')).toHaveCount(0);
  });

  test("an article advertises no Chinese version", async ({ page }) => {
    await page.goto("/en/blog/portfolio-wasm");
    await expect(page.locator('link[hreflang="zh"]')).toHaveCount(0);
    await expect(page.locator('link[hreflang="en"]')).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: /中文, Switch to Chinese/ }),
    ).toHaveAttribute("href", "/zh/blog/articles");
  });
});

test("the contact email is only put together on request", async ({
  page,
  request,
}) => {
  for (const path of ["/en/sections/contact", "/agent.md", "/cv.json", "/en/sections/cv"]) {
    const body = await (await request.get(path)).text();
    expect(body, path).not.toMatch(/[\w.]+@gmail\.com/);
  }

  await page.goto("/en/sections/contact");
  await page.getByRole("button", { name: "Show email" }).click();
  const link = page.locator('a[href^="mailto:"]');
  await expect(link).toBeFocused();
  await expect(link).toHaveText(/^[^@\s]+@[^@\s]+$/);
});

test("the BERLi page shows a capture of both products", async ({ page }) => {
  await page.goto("/en/projects/berli-system");
  for (const name of ["BERLi for People", "BERLi for Edu"]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
    const image = page.getByAltText(new RegExp(name));
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
});

test("the browser records the article visit", async ({ page }) => {
  const id = "9a5f3584-5a8a-4c22-8460-2d775d54d89b";
  let body: unknown;
  await page.route("**/api/visit", (route) => {
    body = route.request().postDataJSON();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true, visits: 41 }),
    });
  });

  await page.goto("/en/blog/portfolio-wasm");
  await expect(page.locator("[data-post-views]")).toHaveText("41");
  expect(body).toEqual({ project_id: id });
});

test.describe("feedback", () => {
  test("validates and submits feedback", async ({ page }) => {
    await page.route("**/api/feedback", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, id: "e2e-feedback" }),
      }),
    );

    await page.goto("/en/blog/portfolio-wasm");
    await expect(page.getByText("Was this useful?")).toBeVisible();

    await openFeedbackDialog(page);
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Feedback" }),
    ).toBeVisible();
    await expect(dialog.getByLabel("Feedback")).toBeVisible();

    await dialog.getByRole("button", { name: "Submit" }).click();
    await expect(
      dialog.getByText("Enter your feedback before submitting."),
    ).toBeVisible();

    await dialog.getByRole("textbox").fill("   ");
    await dialog.getByRole("button", { name: "Submit" }).click();
    await expect(
      dialog.getByText("Enter your feedback before submitting."),
    ).toBeVisible();

    await dialog.getByRole("textbox").fill("Excellent portfolio!");
    await dialog.getByRole("button", { name: "Submit" }).click();

    await expect(
      page.getByText("Thank you for your feedback!"),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

test("the contact questions keep the section rhythm", async ({ page }) => {
  await page.goto("/en/sections/contact");
  const gap = await page.evaluate(() => {
    const header = document.querySelector("[data-page-header]")!;
    const title = document.querySelector("#questions-title")!;
    return Math.round(
      title.getBoundingClientRect().top - header.getBoundingClientRect().bottom,
    );
  });
  expect(gap).toBe(64);
});

test("pages share the leading edge of the header", async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/en/sections/library",
      "/en/sections/about",
      "/en/blog/portfolio-wasm",
      "/en/blog/hardware/minisforum-ms-01",
    ]) {
      await page.goto(path);
      const [wordmark, title] = await page.evaluate(() =>
        ["#navbar a", "main h1"].map((selector) =>
          Math.round(
            document.querySelector(selector)!.getBoundingClientRect().left,
          ),
        ),
      );
      expect(title, `${path} at ${width}`).toBe(wordmark);
    }
  }
});

test("links inside an article look like links", async ({ page }) => {
  await page.goto("/en/blog/portfolio-wasm");
  await expect(
    page.getByRole("main").getByRole("link", { name: "Vercel" }),
  ).toHaveCSS("text-decoration-line", "underline");
});

test("articles and projects keep their actions on screen at 200 percent", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  for (const path of ["/en/blog/portfolio-wasm", "/en/projects/berli-system"]) {
    await page.goto(path);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const right = await page
      .locator("main article :is(a, button):visible")
      .evaluateAll((items) =>
        Math.max(...items.map((item) => item.getBoundingClientRect().right)),
      );
    expect(right, path).toBeLessThanOrEqual(320);
  }
});

test("the Markdown version keeps article metadata apart", async ({ request }) => {
  const body = await (
    await request.get("/en/blog/portfolio-wasm", {
      headers: { accept: "text/markdown" },
    })
  ).text();
  expect(body).toMatch(/^Jun 2024$/m);
  expect(body).toMatch(/^2 min read$/m);
});
