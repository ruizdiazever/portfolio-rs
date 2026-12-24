import { API_URL } from "astro:env/client";
import { fetchJson } from "./api";

const baseUrl = process.env.INTERNAL_API_URL ?? API_URL;

export interface VisitResponse {
  visits: number;
}

export async function getServerVisit(projectId: string): Promise<VisitResponse> {
  return fetchJson<VisitResponse>(`${baseUrl}/visit/${projectId}`, {}, 2_000);
}
