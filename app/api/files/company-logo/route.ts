/**
 * File: app/api/files/company-logo/route.ts
 * URL: /api/files/company-logo
 * Purpose: The company's logo through the shared file proxy (Step 41). "no-store": the URL stays the same when the logo changes.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request) {
    return proxyFile(request, "/company-logo", { noStore: true });
}
