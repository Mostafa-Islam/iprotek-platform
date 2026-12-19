/**
 * File: features/services/dashboard/components/service-widgets.tsx
 * Purpose: Resident Services widgets of the home dashboard (Step 43, async server components): they read the cached GET
 *          /service-dashboard and draw nothing when their section is missing. Every number links to the same list:
 *          - "Service requests to approve" = /service-requests?view=to-approve · "Today's services" = ?view=today
 *          - "Open move-in / move-out forms" = /inspections?status=OPEN · "My services" (residents) = /my-services
 */
import Link from "next/link";
import { CalendarRange, ClipboardCheck, ConciergeBell, Hourglass } from "lucide-react";
import { getTimeZone } from "@/features/auth/data";
import { TopList, WidgetCard, WidgetEmpty } from "@/features/dashboard/components/widget-card";
import type { TopRow } from "@/features/dashboard/types";
import { getServiceDashboard } from "../../data";
import { KIND_LABEL, REQUEST_STATUS_LABEL, REQUEST_STATUS_TONE, visitText } from "../../tones";
import type { ServiceRequest } from "../../types";
import { Tx } from "@/i18n/tx";

const viewAll = (href: string, total: number) => ({ href, label: `View all (${total})` });

const officeRow = (r: ServiceRequest, tz: string): TopRow => ({
    key: r.id,
    href: `/service-requests/${r.id}`,
    primary: `${r.serviceName} · ${visitText(r.startsAt, r.endsAt, tz)}`,
    secondary: `${r.residentName} · ${r.unitNumber} · ${r.assigneeName ?? "Nobody assigned"}`,
    badge: { label: REQUEST_STATUS_LABEL[r.status], tone: REQUEST_STATUS_TONE[r.status] },
});

export async function ServicesToApproveWidget() {
    const list = (await getServiceDashboard())?.toApprove;
    if (!list) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard title="Service requests to approve" icon={Hourglass} iconTone="warning" viewAll={viewAll("/service-requests?view=to-approve", list.total)}>
            <TopList accent="warning" empty="No service request is waiting." rows={list.rows.map((r) => officeRow(r, tz))} />
        </WidgetCard>
    );
}

export async function TodaysServicesWidget() {
    const list = (await getServiceDashboard())?.today;
    if (!list) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard title="Today's services" icon={CalendarRange} iconTone="teal" viewAll={viewAll("/service-requests?view=today", list.total)}>
            <TopList accent="teal" empty="No services today." rows={list.rows.map((r) => officeRow(r, tz))} />
        </WidgetCard>
    );
}

export async function OpenFormsWidget() {
    const list = (await getServiceDashboard())?.openForms;
    if (!list) return null;
    return (
        <WidgetCard title="Open move-in / move-out forms" icon={ClipboardCheck} iconTone="warning" viewAll={viewAll("/inspections?status=OPEN", list.total)}>
            <TopList
                accent="warning"
                empty={<WidgetEmpty tone="success">Every form is closed.</WidgetEmpty>}
                rows={list.rows.map((f) => ({
                    key: f.id,
                    href: `/inspections/${f.id}`,
                    primary: `${KIND_LABEL[f.kind]} · ${f.unitNumber} · ${f.residentName}`,
                    secondary: f.buildingName,
                    badge: { label: f.signedBy.length ? "1 of 2 signed" : "To fill in", tone: "warning" as const },
                }))}
            />
        </WidgetCard>
    );
}

export async function MyServicesWidget() {
    const mine = (await getServiceDashboard())?.mine;
    if (!mine) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard
            title="My services"
            icon={ConciergeBell}
            iconTone="primary"
            viewAll={viewAll("/my-services", mine.total)}
            extra={
                <Link href="/order-service" className="text-small font-medium text-primary-600 hover:underline">
                    <Tx>Order</Tx>
                </Link>
            }
        >
            <TopList
                empty={<WidgetEmpty icon={ConciergeBell}>Nothing ordered — try home cleaning or a car wash.</WidgetEmpty>}
                rows={mine.rows.map((r) => ({ key: r.id, href: "/my-services", primary: r.serviceName, secondary: visitText(r.startsAt, r.endsAt, tz), badge: { label: REQUEST_STATUS_LABEL[r.status], tone: REQUEST_STATUS_TONE[r.status] } }))}
            />
        </WidgetCard>
    );
}
