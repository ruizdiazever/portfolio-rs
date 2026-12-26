import { expect, test } from "@playwright/test";

test.describe("home", () => {
  test("root redirects to the default locale", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBeLessThan(400);
    await expect(page).toHaveURL(/\/en$/);
  });

  test("EN landing renders the main sections", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/en");

    await expect(page).toHaveTitle(/Ever Ruiz Diaz/);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: /Ever Ruiz Diaz/ }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Writing", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Selected work", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Experience", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Daily tools", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "DeepSeek Harness agent harness" }),
    ).toHaveAttribute(
      "href",
      "https://github.com/deepseek-ai/deepseek-harness",
    );
    await expect(
      page.getByRole("link", { name: "Claude Code Desktop coding agent" }),
    ).toHaveAttribute(
      "href",
      "https://code.claude.com/docs/en/desktop-quickstart",
    );
    await expect(
      page.getByRole("link", { name: "MacBook Pro 16 laptop" }),
    ).toHaveAttribute(
      "href",
      "https://www.apple.com/shop/buy-mac/macbook-pro/16-inch",
    );
    const dailyTools = page.locator("section").filter({ hasText: "Daily tools" });
    const icons = dailyTools.locator("svg[data-ui-icon]");
    await expect(icons).toHaveCount(12);
    const iconHrefs = await icons
      .locator("use")
      .evaluateAll((uses) =>
        uses.map((use) => use.getAttribute("href")),
      );
    expect(iconHrefs).toEqual([
      "#tool-deepseek",
      "#tool-claude",
      "#tool-firefox",
      "#tool-bitwarden",
      "#tool-docker",
      "#tool-warp",
      "#tool-zedindustries",
      "#tool-dbdelve",
      "#tool-blender",
      "#tool-autodesk",
      "#tool-amphetamine",
      "#tool-apple",
    ]);
    const headings = (await page.locator("main h2").allTextContents()).map(
      (heading) => heading.trim(),
    );
    expect(headings.slice(0, 5)).toEqual([
      "Selected work",
      "Experience",
      "Writing",
      "Daily tools",
      "Questions",
    ]);
    await expect(
      page.getByRole("link", { name: "Zed editor" }),
    ).toHaveAttribute("href", "https://zed.dev");
    await expect(page.getByText("contributions in the last year")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("sections keep one vertical rhythm", async ({ page }) => {
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/en");

      const { sections, titles, intro, footer } = await page.evaluate(() => {
        const box = (element: Element) => element.getBoundingClientRect();
        const gaps = (elements: Element[]) =>
          elements
            .slice(1)
            .map((element, index) =>
              Math.round(box(element).top - box(elements[index]).bottom),
            );
        const visible = (selector: string) =>
          Array.from(document.querySelectorAll(selector)).filter(
            (element) => box(element).height > 0,
          );
        const blocks = visible(
          "[data-home-intro], [data-home-stack] > section",
        );
        return {
          sections: gaps(blocks),
          titles: blocks.slice(1).map((section) => {
            const title = section.querySelector("h2")!;
            return Math.round(
              box(section.children[1]).top - box(title).bottom,
            );
          }),
          intro: gaps(
            visible(
              "[data-home-intro] > div, [data-home-intro] [data-contributions]",
            ),
          ),
          footer: gaps([
            blocks[blocks.length - 1],
            document.querySelector("footer > div > div")!,
          ]),
        };
      });

      expect(sections).toEqual([64, 64, 64, 64, 64]);
      expect(titles).toEqual([24, 24, 24, 24, 24]);
      expect(new Set(intro)).toEqual(new Set([24]));
      expect(footer).toEqual([64]);
    }
  });

  test("ZH landing is translated", async ({ page }) => {
    await page.goto("/zh");

    await expect(
      page.getByRole("heading", { name: "写作", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "精选项目", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "经历", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "日常工具", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "DeepSeek Harness 智能体工作台" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Claude Code Desktop 编程智能体" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "MacBook Pro 16 笔记本电脑" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Zed 编辑器" }),
    ).toBeVisible();
  });

  test("every landing card links to a page", async ({ page }) => {
    await page.goto("/en");

    const links = page.locator("main a[href^='/en/']");
    const count = await links.count();
    expect(count).toBeGreaterThan(5);

    for (let index = 0; index < count; index++) {
      await expect(links.nth(index)).toHaveAttribute("href", /^\/en\//);
    }
  });

  test("section cards name their page and keep the miniatures decorative", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/en");

    const cards = page.locator("[data-sections] a");
    await expect(cards).toHaveCount(4);
    for (const [name, path] of [
      ["About Based in Rome, Italy", "about"],
      ["CV Experience and skills", "cv"],
      ["Contact I read every message", "contact"],
      ["Library Games, books, comics", "library"],
    ]) {
      const card = cards.and(page.getByRole("link", { name, exact: true }));
      await expect(card).toHaveAttribute(
        "href",
        new RegExp(`^/en/sections/${path}`),
      );
      const [text, art] = await card.evaluate((element) => [
        element.children[0].getBoundingClientRect().bottom,
        element.children[1].getBoundingClientRect().top,
      ]);
      expect(text).toBeLessThanOrEqual(art);
    }

    const markdown = await request.get("/en", {
      headers: { Accept: "text/markdown" },
    });
    expect(await markdown.text()).toContain("[About Based in Rome, Italy]");
  });
});

test.describe("questions", () => {
  test("opens one answer at a time, by click and by keyboard", async ({
    page,
  }) => {
    await page.goto("/en");
    const items = page.locator("details.question");
    const open = page.locator("details.question[open]");
    await expect(items).toHaveCount(4);
    await expect(open).toHaveCount(1);
    await expect(items.first()).toHaveAttribute("open");

    await items.nth(1).locator("summary").click();
    await expect(items.nth(1)).toHaveAttribute("open");
    await expect(open).toHaveCount(1);
    await expect(
      items.nth(1).getByRole("link", { name: "See the project" }),
    ).toHaveAttribute("href", "/en/projects/berli-system");

    await items.nth(2).locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(items.nth(2)).toHaveAttribute("open");
    await expect(open).toHaveCount(1);
  });

  test("the contact pages do not link to themselves", async ({ page }) => {
    for (const path of ["/en/sections/contact", "/contact"]) {
      await page.goto(path);
      await expect(page.locator("details.question a")).toHaveCount(3);
      await expect(
        page.locator("details.question a", { hasText: "Go to contact" }),
      ).toHaveCount(0);
    }
  });

  test("closed answers stay in the Markdown version", async ({ request }) => {
    const markdown = await request.get("/en", {
      headers: { Accept: "text/markdown" },
    });
    const text = await markdown.text();
    expect(text).toContain("### Can agents read this site?");
    expect(text).toContain("Training use is not permitted.");
  });
});
