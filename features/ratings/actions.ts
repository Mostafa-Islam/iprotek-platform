"use server";
/**
 * File: features/ratings/actions.ts
 * Purpose: Server Actions of the ratings (CORE, Step 43): a resident rates a finished job (once, within 14 days — checked by the API),
 *          the office handles a low rating with a note or opens a new work request.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { RatingSource } from "./types";

// Pages that show ratings or jobs to rate
async function send<T>(path: string, body: unknown): Promise<ApiResult<T>> {
    const result = await apiSend<T>("POST", path, body);
    if (result.ok) for (const p of ["/ratings", "/my-services", "/work-requests", "/service-requests", "/dashboard"]) revalidatePath(p, "layout");
    return result;
}

export async function rateJob(body: { source: RatingSource; id: string; stars: number; comment: string | null }) {
    return send<{ id: string }>("/ratings", body);
}

export async function handleRating(id: string, note: string) {
    return send(`/ratings/${id}/handle`, { note });
}

export async function openFollowUp(id: string, body: { title: string; description: string }) {
    return send<{ workRequestId: string; requestNumber: string }>(`/ratings/${id}/follow-up`, body);
}
