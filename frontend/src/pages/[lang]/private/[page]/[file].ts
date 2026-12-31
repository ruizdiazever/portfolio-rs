import type { APIRoute } from "astro";
import { hasSession, PRIVATE_HEADERS, protectedFile, SESSION_COOKIE } from "$lib/common/protectedPages";

/** A file of a protected page. Missing and locked look the same from outside. */
export const GET: APIRoute = async ({ cookies, params, request }) => {
  const open = hasSession(cookies.get(SESSION_COOKIE)?.value);
  const file = open ? await protectedFile(params.page ?? "", params.file ?? "", request) : null;
  return file ?? new Response(null, { status: 404, headers: PRIVATE_HEADERS });
};
