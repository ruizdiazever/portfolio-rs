import type { APIRoute } from "astro";
import { jsonResume } from "$lib/common/cv";

export const prerender = false;

export const GET: APIRoute = () =>
  new Response(JSON.stringify(jsonResume(), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
