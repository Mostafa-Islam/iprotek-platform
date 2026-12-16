/**
 * File: app/api/files/owner-reports/[agreementId]/[month]/route.ts
 * URL: /api/files/owner-reports/<agreement id>/<YYYY-MM>   (?download=1 → save instead of open)
 * Purpose: The PDF of a monthly owner report through the shared file proxy with "no-store" (Step 41): names and rents of tenants,
 *          so every open reaches the API, which checks owner-billing.view + the scope and writes a DOWNLOAD audit row.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/owner-reports/[agreementId]/[month]">) {
    const { agreementId, month } = await params;
    return proxyFile(request, `/owner-monthly-reports/${encodeURIComponent(agreementId)}/${encodeURIComponent(month)}/pdf`, { noStore: true });
}
