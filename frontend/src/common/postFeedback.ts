import { API_URL } from "astro:env/client";
import { ApiError, fetchJson } from "./api";

export type FeedbackResult = "sent" | "limited" | "failed";

export async function postFeedback(
  id: string,
  reaction: number,
  msg: string,
  title: string,
  language: string,
): Promise<FeedbackResult> {
  try {
    await fetchJson(
      `${API_URL}/feedback`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, reaction, msg, title, language }),
      },
      10_000,
    );
    return "sent";
  } catch (error) {
    return error instanceof ApiError && error.status === 429
      ? "limited"
      : "failed";
  }
}
