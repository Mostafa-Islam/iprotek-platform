/**
 * File: app/api/files/my-community/logo/route.ts
 * URL: /api/files/my-community/logo
 * Purpose: The company logo on the residents' Welcome home (community.view; the settings route needs settings.view).
 *          noStore: the same address shows the new logo after a change.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request) {
    return proxyFile(request, "/my-community/logo", { noStore: true });
}
