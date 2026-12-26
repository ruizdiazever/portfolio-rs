import type { APIRoute } from "astro";
import { cvPdfPath } from "$lib/common/cv";
import { getCvPdf } from "$lib/common/cvPdf";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  // The CV used to come in Italian and Spanish too. Those links were public.
  if (params.lang === "it" || params.lang === "es") {
    return new Response(null, { status: 301, headers: { Location: cvPdfPath } });
  }
  if (params.lang !== "en") return new Response("Not found", { status: 404 });

  const pdf = await getCvPdf();
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="Ever-Ruiz-Diaz-CV.pdf"',
      "Cache-Control": "public, max-age=3600",
    },
  });
};
