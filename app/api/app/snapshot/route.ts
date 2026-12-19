/**
 * File: app/api/app/snapshot/route.ts
 * URL: /api/app/snapshot
 * Purpose: The small offline copy of the resident app (Step 44): my name and unit, announcements' titles, my open requests, my coming bookings,
 *          services and classes, my card with its QR as a drawn path. No documents, chats, message texts, phone numbers or amounts.
 *          Each part only with its module and permission; a part that fails is left out.
 */
import { getCurrentUser } from "@/features/auth/data";
import type { MyCommunity } from "@/features/communication/types";
import type { MyCard, MySession } from "@/features/privileges/types";
import { qrPath } from "@/components/ui/qr-code";
import { apiFetchRaw } from "@/lib/api";
import { can, hasModule } from "@/lib/permissions";

async function read<T>(allowed: boolean, path: string): Promise<T | null> {
    if (!allowed) return null;
    const res = await apiFetchRaw(path).catch(() => null);
    return res?.ok ? ((await res.json()) as T) : null;
}

type Request = { requestNumber: string; title: string; status: string; createdAt: string; workOrder: { status: string } | null };
type Booking = { code: string; facilityName: string; startsAt: string; endsAt: string; status: string };
type Order = { code: string; serviceName: string; startsAt: string; endsAt: string; status: string };

export async function GET() {
    const user = await getCurrentUser();
    if (!user?.residentId) return new Response(null, { status: 403 });
    const now = new Date().toISOString();
    const [home, requests, bookings, orders, classes, card] = await Promise.all([
        read<MyCommunity>(hasModule(user, "communication") && can(user, "community.view"), "/my-community"),
        read<Request[]>(hasModule(user, "maintenance") && can(user, "work-requests.view"), "/work-requests"),
        read<{ bookings: Booking[] }>(hasModule(user, "facilities") && can(user, "bookings.view"), "/my-bookings"),
        read<{ requests: Order[] }>(hasModule(user, "services") && can(user, "my-services.view"), "/my-services"),
        read<{ sessions: MySession[] }>(hasModule(user, "privileges") && can(user, "my-privileges.view"), "/my-privileges/classes"),
        read<{ card: MyCard | null }>(hasModule(user, "privileges") && can(user, "my-privileges.view"), "/my-privileges/card"),
    ]);
    const coming = [
        ...(bookings?.bookings ?? []).filter((b) => ["REQUESTED", "CONFIRMED"].includes(b.status)).map((b) => ({ code: b.code, title: b.facilityName, startsAt: b.startsAt })),
        ...(orders?.requests ?? []).filter((o) => !["DONE", "REJECTED", "CANCELLED"].includes(o.status)).map((o) => ({ code: o.code, title: o.serviceName, startsAt: o.startsAt })),
        ...(classes?.sessions ?? []).filter((s) => s.mine?.status === "BOOKED").map((s) => ({ code: "", title: s.title, startsAt: s.startsAt })),
    ].filter((x) => x.startsAt > now);
    const c = card?.card;
    const body = {
        userId: user.id,
        savedAt: now,
        locale: user.locale ?? "en",
        timeZone: user.company?.timeZone,
        company: user.company?.name,
        name: user.name,
        place: home?.resident ? `${home.resident.unitNumber} · ${home.resident.buildingName}` : null,
        announcements: (home?.announcements ?? []).slice(0, 5).map((a) => a.title),
        requests: (requests ?? []).filter((r) => ["SUBMITTED", "APPROVED", "CONVERTED"].includes(r.status) && !["COMPLETED", "CLOSED", "CANCELLED"].includes(r.workOrder?.status ?? "")).slice(0, 20).map((r) => ({ code: r.requestNumber, title: r.title })),
        coming: coming.sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 20),
        card: c?.valid && c.token ? { code: c.code, tier: c.tierName, color: c.tierColor, validUntil: c.validUntil, expiresAt: c.tokenExpiresAt, qr: qrPath(c.token) } : null,
    };
    return Response.json(body, { headers: { "cache-control": "no-store" } });
}
