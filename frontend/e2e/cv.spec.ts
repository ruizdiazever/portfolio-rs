import { expect, test } from "@playwright/test";

test.describe("cv", () => {
  test("the page keeps to the basics and links one PDF", async ({ page }) => {
    await page.goto("/en/sections/cv");
    for (const heading of ["Experience", "Skills", "Education", "Languages"]) {
      await expect(
        page.getByRole("heading", { name: heading, exact: true }),
      ).toBeVisible();
    }
    await expect(page.locator("[data-cv-experience] li")).toHaveCount(5);
    await expect(page.locator('main a[href^="/cv/"]')).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: "Download PDF", exact: true }),
    ).toHaveAttribute("href", "/cv/en.pdf");
  });

  test("the PDF is one tagged page", async ({ request }) => {
    const response = await request.get("/cv/en.pdf");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("application/pdf");
    expect(response.headers()["content-disposition"]).toContain(
      "Ever-Ruiz-Diaz-CV.pdf",
    );

    const source = (await response.body()).toString("latin1");
    expect(source.startsWith("%PDF-1.7")).toBe(true);
    expect(source.match(/\/Type \/Page\b/g)).toHaveLength(1);
    expect(source).toContain("/StructTreeRoot");
  });

  test("the old Italian and Spanish PDFs lead to the English one", async ({
    request,
  }) => {
    for (const locale of ["it", "es"]) {
      const response = await request.get(`/cv/${locale}.pdf`, {
        maxRedirects: 0,
      });
      expect(response.status()).toBe(301);
      expect(response.headers().location).toBe("/cv/en.pdf");
    }
  });

  test("an unknown language is a 404", async ({ request }) => {
    expect((await request.get("/cv/xx.pdf")).status()).toBe(404);
  });

  test("publishes JSON Resume without private contact details", async ({
    request,
  }) => {
    const response = await request.get("/cv.json");
    expect(response.status()).toBe(200);
    const resume = await response.json();
    expect(resume.basics.name).toBe("Ever Ruiz Diaz");
    expect(resume.work.length).toBeGreaterThan(3);
    expect(resume.basics.phone).toBeUndefined();
    expect(resume.basics.email).toBeUndefined();
    expect(resume.basics.location.address).toBeUndefined();
  });

  test("the footer reaches work, writing and the CV", async ({ page }) => {
    await page.goto("/en/sections/cv");
    const footer = page.locator("footer");
    for (const [name, href] of [
      ["Work", "/en#work"],
      ["Writing", "/en/blog/articles"],
      ["CV", "/en/sections/cv"],
    ]) {
      await expect(
        footer.getByRole("link", { name, exact: true }),
      ).toHaveAttribute("href", href);
      await expect(
        page.locator("header nav").getByRole("link", { name, exact: true }),
      ).toHaveCount(0);
    }
  });
});
