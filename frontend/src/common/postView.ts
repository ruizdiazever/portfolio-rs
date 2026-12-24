import { API_URL } from "astro:env/client";
import { fetchJson } from "./api";

/** Returns the new count, or undefined when the API could not record it. */
export async function postVisit(projectId: string): Promise<number | undefined> {
  try {
    const { visits } = await fetchJson<{ visits: number }>(`${API_URL}/visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId }),
      keepalive: true,
    });
    return Number.isFinite(visits) ? visits : undefined;
  } catch {
    return undefined;
  }
}
