"use server";
/**
 * File: features/platform/actions.ts
 * Purpose: WRITE — Server Actions of the Super Admin portal: create / edit a company, suspend / activate,
 *          a module's subscription, a new activation link for a pending admin, a test email (Step 41), and support visits:
 *          enterCompany (support token → its own httpOnly cookie → company portal) and exitSupport.
 *          /platform/… calls always use the platform login token (lib/api.ts).
 */
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { activationUrl } from "@/features/auth/activation";
import { type ApiResult, apiSend } from "@/lib/api";
import { secureCookies } from "@/lib/demo-mode";
import { SUPPORT_COOKIE, SUPPORT_MAX_AGE } from "@/lib/session";

// Portal pages that show companies
function refresh(id?: string) {
    revalidatePath("/platform");
    revalidatePath("/platform/companies");
    if (id) revalidatePath(`/platform/companies/${id}`);
}

// New company + first admin → the admin's activation link (shown once)
export async function createCompany(payload: unknown): Promise<ApiResult<{ id: string; code: string; activationUrl: string }>> {
    const result = await apiSend<{ id: string; code: string; activationToken: string }>("POST", "/platform/companies", payload);
    if (!result.ok) return result;
    refresh();
    return { ok: true, data: { id: result.data.id, code: result.data.code, activationUrl: activationUrl(result.data.activationToken) } };
}

// Saves the Edit Company form (profile)
export async function updateCompany(id: string, payload: unknown): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/platform/companies/${id}`, payload);
    if (result.ok) refresh(id);
    return result;
}

// Suspend (reason required) / activate
export async function setCompanyStatus(id: string, status: "ACTIVE" | "INACTIVE", reason?: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/platform/companies/${id}/status`, { status, reason: reason ?? null });
    if (result.ok) refresh(id);
    return result;
}

// One module's subscription (on / off, dates, notes)
export async function setCompanyModule(id: string, module: string, payload: unknown): Promise<ApiResult<unknown>> {
    const result = await apiSend("PUT", `/platform/companies/${id}/modules/${module}`, payload);
    if (result.ok) refresh(id);
    return result;
}

// May the company's assistant answer with iProtek's own AI key when it has none? (Step 44)
export async function setAssistantKey(id: string, allowed: boolean): Promise<ApiResult<unknown>> {
    const result = await apiSend("PUT", `/platform/companies/${id}/assistant-key`, { allowed });
    if (result.ok) refresh(id);
    return result;
}

// New 7-day activation link for a pending admin
export async function newAdminLink(id: string, userId: string): Promise<ApiResult<{ url: string }>> {
    const result = await apiSend<{ activationToken: string }>("POST", `/platform/companies/${id}/admins/${userId}/activation-link`);
    return result.ok ? { ok: true, data: { url: activationUrl(result.data.activationToken) } } : result;
}

// A test email with the company's sender name (sent within a minute; the company sees it in its Email log)
export async function sendTestEmail(id: string, to: string): Promise<ApiResult<unknown>> {
    return apiSend("POST", `/platform/companies/${id}/test-email`, { to });
}

// "Enter company": starts a support visit, keeps its 1-hour token in its own cookie and opens the company portal
export async function enterCompany(id: string, reason: string): Promise<ApiResult<never>> {
    const result = await apiSend<{ token: string }>("POST", `/platform/companies/${id}/support-sessions`, { reason: reason.trim() || null });
    if (!result.ok) return result;
    (await cookies()).set(SUPPORT_COOKIE, result.data.token, {
        httpOnly: true,
        secure: secureCookies(), // HTTPS only: production / COOKIE_SECURE (Step 45)
        sameSite: "lax",
        path: "/",
        maxAge: SUPPORT_MAX_AGE,
    });
    redirect("/locations/buildings");
}

// "Exit": ends the visit (its token stops working), removes the cookie, back to the company's page
export async function exitSupport(sessionId: string, companyId: string): Promise<void> {
    await apiSend("POST", `/platform/support-sessions/${sessionId}/end`);
    (await cookies()).delete(SUPPORT_COOKIE);
    revalidatePath(`/platform/companies/${companyId}`);
    redirect(`/platform/companies/${companyId}`);
}
