import type { APIRoute } from "astro";
import { habitatFile, hasSession, PRIVATE_HEADERS, SESSION_COOKIE } from "$lib/common/habitat";

/** A file of the private page. Missing and locked look the same from outside. */
export const GET: APIRoute = async ({ cookies, params, request }) => {
  const open = hasSession(cookies.get(SESSION_COOKIE)?.value);
  const file = open ? await habitatFile(params.file ?? "", request) : null;
  return file ?? new Response(null, { status: 404, headers: PRIVATE_HEADERS });
};
