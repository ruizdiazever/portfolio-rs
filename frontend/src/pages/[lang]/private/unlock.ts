import type { APIRoute } from "astro";
import {
  checkPin,
  clientAddress,
  createSession,
  PRIVATE_HEADERS,
  protectedPagesOn,
  SESSION_COOKIE,
  SESSION_SECONDS,
} from "$lib/common/protectedPages";

const answer = (status: number) => Response.json({ open: status === 200 }, { status, headers: PRIVATE_HEADERS });

export const POST: APIRoute = async ({ clientAddress: peer, cookies, request }) => {
  if (!protectedPagesOn) return new Response(null, { status: 404, headers: PRIVATE_HEADERS });
  // JSON only: another site cannot send it without a preflight, which fails.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return answer(415);

  let pin: unknown;
  try {
    pin = ((await request.json()) as { pin?: unknown } | null)?.pin;
  } catch {
    return answer(400);
  }

  const result = checkPin(pin, clientAddress(peer, request.headers.get("x-forwarded-for")));
  if (result === "limited") return answer(429);
  if (result === "wrong") return answer(401);

  cookies.set(SESSION_COOKIE, createSession(), {
    httpOnly: true,
    maxAge: SESSION_SECONDS,
    path: "/",
    sameSite: "lax",
    secure: true,
  });
  return answer(200);
};
