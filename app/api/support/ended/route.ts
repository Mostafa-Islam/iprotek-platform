/**
 * File: app/api/support/ended/route.ts
 * URL: /api/support/ended
 * Purpose: The API refused the support token (the visit ended or its hour is over): remove the support cookie
 *          and go back to the Super Admin portal. lib/api.ts sends the browser here on that 401.
 */
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { SUPPORT_COOKIE } from "@/lib/session";

export async function GET(req: NextRequest) {
    (await cookies()).delete(SUPPORT_COOKIE);
    return NextResponse.redirect(new URL("/platform/companies?visit=ended", req.nextUrl));
}
