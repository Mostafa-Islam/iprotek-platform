/**
 * File: features/facilities/dashboard/components/facility-widgets.tsx
 * Purpose: Facility Booking widgets of the home dashboard (Step 37; async server components, each in its own <Suspense> on
 *          the page). They read the cached GET /facility-dashboard and render nothing when their section is missing.
 *          Every row and "View all" links to the list filtered the same way by the API:
 *          - "Bookings to approve" (= /bookings?view=to-approve, oldest request first; warning colour)
 *          - "Today's bookings"     (= /bookings?view=today; a calm empty state)
 *          - "Blocked for overdue rent" (= /facilities?tab=blocked&source=ARREARS; only when there are some, Step 40)
 *          - "My bookings"          (residents: their unit's next bookings = /my-bookings; "Book a facility" link)
 *          Uses the core widget parts (module → core imports are allowed).
 */
import Link from "next/link";
import { CalendarCheck2, CalendarPlus, CalendarRange, Hourglass, Lock } from "lucide-react";
import { KpiTile, TopList, WidgetCard, WidgetEmpty } from "@/features/dashboard/components/widget-card";
import type { TopRow } from "@/features/dashboard/types";
import { getTimeZone } from "@/features/auth/data";
import { windowText } from "../../slots";
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_TONE } from "../../tones";
import type { Booking } from "../../types";
import { getFacilityDashboard } from "../data";
import { Tx } from "@/i18n/tx";

const viewAll = (href: string, total: number) => ({ href, label: `View all (${total})` });

// The cached dashboard (the catalog shows these widgets only when the company has the module)
const dashboard = () => getFacilityDashboard();

// One office row: facility + time, resident + unit, the status
const officeRow = (b: Booking, tz: string): TopRow => ({
    key: b.id,
    href: `/bookings/${b.id}`,
    primary: `${b.facilityName} · ${windowText(b.startsAt, b.endsAt, tz)}`,
    secondary: `${b.residentName} · ${b.unitNumber}${b.pax > 1 ? ` · ${b.pax} people` : ""}`,
    badge: { label: BOOKING_STATUS_LABEL[b.status], tone: BOOKING_STATUS_TONE[b.status] },
});

export async function BookingsToApproveWidget() {
    const list = (await dashboard())?.toApprove;
    if (!list) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard title="Bookings to approve" icon={Hourglass} iconTone="warning" viewAll={viewAll("/bookings?view=to-approve", list.total)}>
            <TopList accent="warning" empty="No booking is waiting." rows={list.rows.map((b) => officeRow(b, tz))} />
        </WidgetCard>
    );
}

export async function TodaysBookingsWidget() {
    const list = (await dashboard())?.today;
    if (!list) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard title="Today's bookings" icon={CalendarRange} iconTone="teal" viewAll={viewAll("/bookings?view=today", list.total)}>
            <TopList accent="teal" empty="No facility bookings today." rows={list.rows.map((b) => officeRow(b, tz))} />
        </WidgetCard>
    );
}

export async function ArrearsBlocksWidget() {
    const blocks = (await dashboard())?.arrearsBlocks;
    if (!blocks) return null;
    const href = "/facilities?tab=blocked&source=ARREARS";
    return (
        <WidgetCard title="Blocked for overdue rent" icon={Lock} iconTone="danger" viewAll={viewAll(href, blocks.total)}>
            <KpiTile size="slim" label="Units that can't book facilities" value={blocks.total} caption="Allowed again when the rent is paid" href={href} tone="danger" />
        </WidgetCard>
    );
}

export async function MyBookingsWidget() {
    const mine = (await dashboard())?.mine;
    if (!mine) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard title="My bookings" icon={CalendarCheck2} iconTone="primary" viewAll={viewAll("/my-bookings", mine.total)} extra={!mine.blockedReason && <BookLink />}>
            {mine.blockedReason && <p className="mb-3 text-small text-danger-ink"><Tx>New bookings are blocked for your unit: {mine.blockedReason}</Tx></p>}
            <TopList
                rows={mine.rows.map(
                    (b): TopRow => ({
                        key: b.id,
                        href: "/my-bookings",
                        primary: b.facilityName,
                        secondary: windowText(b.startsAt, b.endsAt, tz),
                        badge: { label: BOOKING_STATUS_LABEL[b.status], tone: BOOKING_STATUS_TONE[b.status] },
                    }),
                )}
                empty={<WidgetEmpty icon={CalendarPlus}>Nothing booked ahead — book the gym, pool or BBQ area.</WidgetEmpty>}
            />
        </WidgetCard>
    );
}

// "Book a facility" next to the title
function BookLink() {
    return (
        <Link href="/book" className="inline-flex items-center gap-1 text-small font-medium text-primary-600 hover:underline">
            <CalendarPlus className="size-3.5" aria-hidden /> <Tx>Book</Tx>
        </Link>
    );
}
