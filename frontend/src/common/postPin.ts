import { ApiError, fetchJson } from "./api";

export type UnlockResult = "open" | "wrong" | "limited" | "failed";

export async function postPin(url: string, pin: string): Promise<UnlockResult> {
  try {
    await fetchJson(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      },
      10_000,
    );
    return "open";
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return "wrong";
    if (error instanceof ApiError && error.status === 429) return "limited";
    return "failed";
  }
}
