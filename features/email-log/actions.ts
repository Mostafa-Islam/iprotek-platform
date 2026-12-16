"use server";
/**
 * File: features/email-log/actions.ts
 * Purpose: "Send again" of the email log (Step 41, email-log.edit). The API says no when the email isn't needed any more (the rent
 *          was paid) or is still waiting.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";

export async function resendEmail(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/email-log/${id}/resend`, {});
    if (result.ok) revalidatePath("/settings/email-log");
    return result;
}
