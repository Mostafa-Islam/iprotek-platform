/**
 * File: app/(company)/service-requests/page.tsx
 * URL: /service-requests  (?view=to-approve|to-assign|today|upcoming · ?charged=no · ?serviceId= · ?day=YYYY-MM-DD = the day calendar ·
 *      ?new=1 = open "Order for a resident")
 * Purpose: Service requests (Resident Services module, service-requests.view, Step 43) inside the user's scope — technicians see the ones
 *          assigned to them: quick views with the API's counts, the list with its steps, the calendar of one day.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { CalendarDays, ConciergeBell } from "lucide-react";
import { z } from "zod";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import OrderForResidentButton from "@/features/services/components/order-for-resident-button";
import RequestsDay from "@/features/services/components/requests-day";
import RequestsTable from "@/features/services/components/requests-table";
import { getRequestFormOptions, getServiceRequests } from "@/features/services/data";
import { REQUEST_VIEW_LABEL } from "@/features/services/tones";
import { REQUEST_VIEWS, type RequestCounts, type RequestView } from "@/features/services/types";
import { todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { pickFlag, pickOne } from "@/lib/url-filters";
import { cn } from "@/lib/utils";

const COUNT: Record<RequestView, keyof RequestCounts> = { "to-approve": "toApprove", "to-assign": "toAssign", today: "today", upcoming: "upcoming" };

// Page shell: data and searchParams are read inside <Suspense> (Cache Components)
export default function ServiceRequestsPage({ searchParams }: PageProps<"/service-requests">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading service requests…</p>}>
            <RequestsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function RequestsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const [user, tz, params] = await Promise.all([getCurrentUser(), getTimeZone(), searchParams]);
    if (!hasModule(user, "services")) return <EmptyState icon={ConciergeBell} title="Module not enabled" description="Resident Services isn't part of your company's subscription." />;
    if (!userCan(user, "service-requests.view")) forbidden();

    const day = pickOne(params.day, z.iso.date());
    const view = day ? undefined : pickOne(params.view, z.enum(REQUEST_VIEWS));
    const charged = day || view ? undefined : pickOne(params.charged, z.literal("no"));
    const serviceId = pickOne(params.serviceId, z.uuid());
    const can = { create: userCan(user, "service-requests.create"), edit: userCan(user, "service-requests.edit"), approve: userCan(user, "service-requests.approve") };
    const [{ rows, counts, truncated }, options] = await Promise.all([getServiceRequests(day ? { from: day, to: day } : { view, charged, serviceId }), getRequestFormOptions()]);
    const today = todayKey(tz);

    // Quick views as links: To approve · To assign · Today · Next 14 days · To charge · All · Calendar
    const tabs = [
        ...REQUEST_VIEWS.map((v) => ({ key: v, href: `/service-requests?view=${v}`, label: REQUEST_VIEW_LABEL[v], count: counts[COUNT[v]], on: view === v, attention: (v === "to-approve" || v === "to-assign") && counts[COUNT[v]] > 0 })),
        { key: "charge", href: "/service-requests?charged=no", label: "To charge", count: counts.toCharge, on: !!charged, attention: false },
        { key: "all", href: "/service-requests", label: "All", count: undefined, on: !view && !charged && !day, attention: false },
        { key: "day", href: `/service-requests?day=${today}`, label: "Calendar", count: undefined, on: !!day, attention: false },
    ];

    return (
        <>
            <PageHeader
                title="Service requests"
                description={user?.role?.scope === "own" ? "Services assigned to you" : "What residents ordered — approve, assign and finish"}
                actions={can.create && <OrderForResidentButton options={options} today={today} defaultOpen={pickFlag(params.new)} />}
            />
            <nav aria-label="Quick views" className="mb-4 flex flex-wrap gap-2">
                {tabs.map((t) => (
                    <Link
                        key={t.key}
                        href={t.href}
                        aria-current={t.on ? "page" : undefined}
                        className={cn(
                            "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-small font-medium",
                            t.on ? "border-primary-600 bg-primary-600 text-white" : t.attention ? "border-warning-line bg-warning-soft text-warning-ink" : "border-border bg-surface text-ink-2 hover:bg-bg",
                        )}
                    >
                        {t.key === "day" && <CalendarDays className="size-4" />}
                        {t.label}
                        {t.count !== undefined && ` (${t.count})`}
                    </Link>
                ))}
            </nav>
            <UrlFilterNote labels={serviceId && !day ? [rows[0]?.serviceName ?? "One service"] : []} clearHref={view ? `/service-requests?view=${view}` : "/service-requests"} />
            {truncated && <p className="mb-3 text-small text-warning-ink">Showing the first 500 requests — choose a quick view to narrow the list.</p>}
            {day ? <RequestsDay day={day} today={today} rows={rows} tz={tz} /> : <RequestsTable data={rows} can={can} options={options} />}
        </>
    );
}
