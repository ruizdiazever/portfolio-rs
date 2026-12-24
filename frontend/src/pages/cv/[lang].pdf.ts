import type { APIRoute } from "astro";
import { CV_LOCALES } from "$lib/common/cv";
import { getCvPdf } from "$lib/common/cvPdf";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const locale = CV_LOCALES.find((value) => value === params.lang);
  if (!locale) return new Response("Not found", { status: 404 });

  const pdf = await getCvPdf(locale);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Ever-Ruiz-Diaz-CV-${locale}.pdf"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
};
