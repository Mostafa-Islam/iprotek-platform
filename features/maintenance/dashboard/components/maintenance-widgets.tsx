/**
 * File: features/maintenance/dashboard/components/maintenance-widgets.tsx
 * Purpose: Asset & Maintenance widgets of the home dashboard (async server components, each inside its own
 *          <Suspense> on the page). They read the cached GET /maintenance/dashboard — numbers computed by the API with
 *          the lists' own rules — and render nothing when their section is missing (no permission / other view).
 *          Every number and row links to the list filtered the same way (e.g. Overdue → /work-orders?overdue=1).
 *          Presentation only: colours carry meaning (overdue = danger, due today = warning, completed = success), a
 *          good zero turns calm ("All on time"). Uses the core widget parts (module → core imports are allowed).
 *          Tenant visits (Step 35): "Visits to book" and "Today's visits" (= /appointments?view=to-book / today), and
 *          today's visits first in "My work".
 *          DLP (Step 36): "Overdue defects" (= /defects?overdue=1), "Defects with contractors" per contractor (the links use the
 *          API's own status list) and "DLP ending soon" (= /dlp-periods?alert=ending, + the ended ones not closed yet).
 */
import {
    AlarmClock,
    BadgeCheck,
    Bug,
    HardHat,
    BarChart3,
    CalendarClock,
    CalendarRange,
    CircleCheck,
    ClipboardList,
    DoorOpen,
    Gauge,
    Hammer,
    Inbox,
    ListChecks,
    Package,
    ShieldCheck,
    TriangleAlert,
    Wrench,
} from "lucide-react";
import { KpiTile, TopList, WidgetCard, WidgetEmpty } from "@/features/dashboard/components/widget-card";
import type { TopRow } from "@/features/dashboard/types";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import { daysBetween, formatDate } from "@/lib/format";
import { APPOINTMENT_STATUS_LABEL, APPOINTMENT_STATUS_TONE } from "../../appointments/tones";
import { windowText } from "../../appointments/window";
import { WO_PRIORITY_LABEL, WO_PRIORITY_TONE, WO_STATUS_LABEL, WO_STATUS_TONE } from "../../work-orders/tones";
import AddWorkRequestButton from "../../work-requests/components/add-work-request-button";
import { getWorkRequestFormOptions } from "../../work-requests/data";
import { WR_STATUS_LABEL, WR_STATUS_TONE } from "../../work-requests/tones";
import { getMaintenanceDashboard } from "../data";
import type { CompanyDashboard, DashboardVisit, DashboardWorkOrder, OwnDashboard } from "../types";
import TrendChart from "./trend-chart";

// The two views of the API answer
async function company(): Promise<CompanyDashboard | undefined> {
    const d = await getMaintenanceDashboard();
    return d?.view === "company" ? d : undefined;
}
async function own(): Promise<OwnDashboard | undefined> {
    const d = await getMaintenanceDashboard();
    return d?.view === "own" ? d : undefined;
}

// "View all (12)" — the same total as the list it opens
const viewAll = (href: string, total: number) => ({ href, label: `View all (${total})` });

// A work-order row of "My work": number + title, building + status, overdue / priority / status badge, due date
const woRow = (w: DashboardWorkOrder): TopRow => ({
    key: w.id,
    href: `/work-orders/${w.id}`,
    primary: `${w.woNumber} · ${w.title}`,
    secondary: `${w.buildingName} · ${WO_STATUS_LABEL[w.status]}`,
    badge: w.overdue
        ? { label: "Overdue", tone: "danger" }
        : w.priority
          ? { label: WO_PRIORITY_LABEL[w.priority], tone: WO_PRIORITY_TONE[w.priority] }
          : { label: WO_STATUS_LABEL[w.status], tone: WO_STATUS_TONE[w.status] },
    right: w.dueDate ? formatDate(w.dueDate) : "No due date",
    accent: w.overdue ? "danger" : "primary",
});

// A tenant visit row: window (or "no time yet"), unit + contact, status badge; links to the work order
const visitRow = (v: DashboardVisit, tz: string, timeOnly = false): TopRow => ({
    key: v.id,
    href: `/work-orders/${v.workOrderId}`,
    primary: `${v.woNumber} · ${v.workOrderTitle}`,
    secondary: `${v.unitNumber}, ${v.buildingName}${v.contactName ? ` · ${v.contactName}` : ""}`,
    badge: v.changeRequested ? { label: "New time asked", tone: "warning" } : { label: APPOINTMENT_STATUS_LABEL[v.status], tone: APPOINTMENT_STATUS_TONE[v.status] },
    right: v.startsAt ? (timeOnly ? windowText(v.startsAt, v.endsAt ?? undefined, tz).split(", ")[1] : windowText(v.startsAt, v.endsAt ?? undefined, tz)) : v.dueDate ? `Due ${formatDate(v.dueDate)}` : undefined,
    accent: v.status === "CONFIRMED" ? "success" : v.status === "TO_BOOK" ? "warning" : "primary",
});

// An overdue row of "Needs attention": priority badge, building, "3 days late" (the API's today − due date)
const lateRow = (w: DashboardWorkOrder, today: string): TopRow => {
    const late = w.dueDate ? daysBetween(w.dueDate, today) : 0;
    return {
        key: w.id,
        href: `/work-orders/${w.id}`,
        primary: `${w.woNumber} · ${w.title}`,
        secondary: w.buildingName,
        badge: w.priority ? { label: WO_PRIORITY_LABEL[w.priority], tone: WO_PRIORITY_TONE[w.priority] } : undefined,
        right: late > 0 ? `${late} day${late === 1 ? "" : "s"} late` : "Overdue",
        rightTone: "danger",
    };
};

// ---------- PPM compliance ring (share of the due PPM work done on time) ----------
function PpmRing({ value }: { value: number }) {
    const r = 15;
    const length = 2 * Math.PI * r;
    const shown = Math.min(100, Math.max(0, value));
    return (
        <svg viewBox="0 0 40 40" className="size-9 shrink-0 -rotate-90" aria-hidden>
            <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" className="stroke-teal-soft" />
            <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-teal" strokeDasharray={length} strokeDashoffset={length * (1 - shown / 100)} />
        </svg>
    );
}

// ---------- KPI rows (company view): 4 main tiles + 4 slim ones ----------
export async function MaintenanceKpisWidget() {
    const [d, user] = await Promise.all([company(), getCurrentUser()]);
    if (!d) return null;
    const k = d.kpis;
    const ppm = k.ppmCompliance;
    const ppmHref = ppm && (userCan(user, "reports.view") ? `/reports/ppm?from=${ppm.from}&to=${ppm.to}` : "/ppm");

    const main = [
        k.openWorkOrders !== undefined && (
            <KpiTile key="open" label="Open work orders" value={k.openWorkOrders} caption="Open, in progress, on hold" href="/work-orders?status=OPEN,IN_PROGRESS,ON_HOLD" tone="primary" icon={ClipboardList} />
        ),
        k.overdue !== undefined && (
            <KpiTile key="overdue" label="Overdue" value={k.overdue} caption="Past the due date" calm={k.overdue === 0 ? "All on time" : undefined} href="/work-orders?overdue=1" tone="danger" icon={AlarmClock} />
        ),
        k.dueToday !== undefined && (
            <KpiTile key="today" label="Due today" value={k.dueToday} caption="Still open" calm={k.dueToday === 0 ? "Nothing due today" : undefined} href="/work-orders?due=today" tone="warning" icon={CalendarClock} />
        ),
        k.completedThisMonth !== undefined && (
            <KpiTile key="done" label="Completed this month" value={k.completedThisMonth} caption="Completed or closed" href="/work-orders?completed=month" tone="success" icon={CircleCheck} />
        ),
    ].filter(Boolean);

    const slim = [
        ppm && (
            <KpiTile
                key="ppm"
                size="slim"
                label="PPM compliance"
                value={ppm.value === null ? <span className="text-small font-semibold text-ink-3">Nothing due yet</span> : `${ppm.value} %`}
                caption={ppm.value === null ? "This month" : `${ppm.onTime} of ${ppm.due} on time this month`}
                href={ppmHref}
                tone="teal"
                icon={CalendarRange}
                visual={ppm.value === null ? undefined : <PpmRing value={ppm.value} />}
            />
        ),
        k.waitingReview !== undefined && (
            <KpiTile
                key="review"
                size="slim"
                label="Requests to review"
                value={k.waitingReview}
                caption="Submitted or approved"
                calm={k.waitingReview === 0 ? "All reviewed" : undefined}
                href="/work-requests?status=SUBMITTED,APPROVED"
                tone="indigo"
                icon={Inbox}
            />
        ),
        k.underMaintenance !== undefined && (
            <KpiTile key="assets" size="slim" label="Assets under maintenance" value={k.underMaintenance} caption="Set by open work orders" href="/assets?status=UNDER_MAINTENANCE" tone="purple" icon={Wrench} />
        ),
        k.stock && (
            <KpiTile
                key="stock"
                size="slim"
                label="Low / out of stock"
                value={k.stock.low + k.stock.out}
                caption={`${k.stock.low} low · ${k.stock.out} out`}
                calm={k.stock.low + k.stock.out === 0 ? "All in stock" : undefined}
                href="/parts?stock=LOW,OUT"
                tone={k.stock.out > 0 ? "danger" : "warning"}
                icon={Package}
            />
        ),
    ].filter(Boolean);

    if (main.length + slim.length === 0) return null;
    return (
        <section aria-labelledby="kpi-heading" className="space-y-3">
            <h2 id="kpi-heading" className="flex items-center gap-2 font-semibold text-ink">
                <Gauge className="size-4 text-primary-600" aria-hidden />
                Asset & Maintenance today
            </h2>
            {main.length > 0 && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{main}</div>}
            {slim.length > 0 && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{slim}</div>}
        </section>
    );
}

// ---------- Created vs completed, last 30 days (Daily / Weekly toggle in the chart) ----------
export async function TrendWidget() {
    const trend = (await company())?.trend;
    if (!trend) return null;
    return (
        <WidgetCard
            title="Work orders — last 30 days"
            icon={BarChart3}
            extra={
                // Totals from the API = the chart's legend (same colours as the bars)
                <p className="flex flex-wrap items-center gap-2 text-caption font-medium tabular-nums">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-2.5 py-1 text-primary-700">
                        <span className="size-2 rounded-full bg-primary-500" aria-hidden />
                        {trend.created} created
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-success-ink">
                        <span className="size-2 rounded-full bg-success" aria-hidden />
                        {trend.completed} completed
                    </span>
                </p>
            }
        >
            {trend.created + trend.completed === 0 ? <WidgetEmpty icon={BarChart3}>No work orders created or completed in the last 30 days.</WidgetEmpty> : <TrendChart days={trend.days} />}
        </WidgetCard>
    );
}

// ---------- Needs attention: top-5 overdue work orders ----------
export async function OverdueWidget() {
    const d = await company();
    const list = d?.lists.overdueWorkOrders;
    if (!d || !list) return null;
    return (
        <WidgetCard title="Needs attention" icon={TriangleAlert} iconTone="danger" viewAll={viewAll("/work-orders?overdue=1", list.total)}>
            <TopList
                accent="danger"
                rows={list.rows.map((w) => lateRow(w, d.today))}
                empty={
                    <WidgetEmpty icon={CircleCheck} tone="success">
                        Nothing overdue — good job
                    </WidgetEmpty>
                }
            />
        </WidgetCard>
    );
}

// ---------- Top-5 lists (company view) ----------
export async function ReviewWidget() {
    const list = (await company())?.lists.requestsToReview;
    if (!list) return null;
    return (
        <WidgetCard title="Requests waiting for review" icon={Inbox} iconTone="indigo" viewAll={viewAll("/work-requests?status=SUBMITTED,APPROVED", list.total)}>
            <TopList
                accent="indigo"
                empty="No requests waiting for review."
                rows={list.rows.map((r) => ({
                    key: r.id,
                    href: `/work-requests/${r.id}`,
                    primary: `${r.requestNumber} · ${r.title}`,
                    secondary: `${r.requesterName} · ${r.buildingName}`,
                    badge: { label: WR_STATUS_LABEL[r.status], tone: WR_STATUS_TONE[r.status] },
                }))}
            />
        </WidgetCard>
    );
}

export async function PpmDueWidget() {
    const list = (await company())?.lists.ppmDue;
    if (!list) return null;
    return (
        <WidgetCard title="PPM due in the next 7 days" icon={CalendarRange} iconTone="teal" viewAll={viewAll("/ppm?due=week", list.total)}>
            <TopList
                accent="teal"
                empty="No PPM due in the next 7 days."
                rows={list.rows.map((p) => ({
                    key: p.id,
                    href: `/ppm/${p.id}`,
                    primary: `${p.planNumber} · ${p.title}`,
                    secondary: p.buildingName,
                    right: p.upcomingDue ? formatDate(p.upcomingDue) : undefined,
                }))}
            />
        </WidgetCard>
    );
}

export async function LowStockWidget() {
    const list = (await company())?.lists.lowStock;
    if (!list) return null;
    return (
        <WidgetCard title="Low-stock parts" icon={Package} iconTone="warning" viewAll={viewAll("/parts?stock=LOW,OUT", list.total)}>
            <TopList
                accent="warning"
                empty="Every part is above its reorder level."
                rows={list.rows.map(
                    (p): TopRow => ({
                        key: p.id,
                        href: `/parts/${p.id}`,
                        primary: `${p.partCode} · ${p.name}`,
                        secondary: `${p.onHand} on hand · reorder at ${p.minQuantity}`,
                        badge: p.stockStatus === "OUT" ? { label: "Out", tone: "danger" } : { label: "Low", tone: "warning" },
                        accent: p.stockStatus === "OUT" ? "danger" : undefined,
                    }),
                )}
            />
        </WidgetCard>
    );
}

export async function WarrantyWidget() {
    const list = (await company())?.lists.warranties;
    if (!list) return null;
    return (
        <WidgetCard title="Warranties expiring soon" icon={ShieldCheck} iconTone="purple" viewAll={viewAll("/assets?warranty=soon", list.total)}>
            <TopList
                accent="purple"
                empty="No warranties expiring soon."
                rows={list.rows.map((a) => ({
                    key: a.id,
                    href: `/assets/${a.id}`,
                    primary: `${a.assetCode} · ${a.name}`,
                    secondary: a.buildingName,
                    right: a.warrantyDays === 0 ? "Expires today" : `In ${a.warrantyDays} day${a.warrantyDays === 1 ? "" : "s"}`,
                }))}
            />
        </WidgetCard>
    );
}

// ---------- My work (scope own: technicians) ----------
export async function MyWorkWidget() {
    const work = (await own())?.myWork;
    if (!work) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard title="My work" icon={Hammer} viewAll={{ href: "/work-orders", label: "My work orders" }}>
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <KpiTile size="slim" label="Due today" value={work.dueToday} calm={work.dueToday === 0 ? "Nothing due today" : undefined} href="/work-orders?due=today" tone="warning" icon={CalendarClock} />
                <KpiTile size="slim" label="Overdue" value={work.overdue} calm={work.overdue === 0 ? "All on time" : undefined} href="/work-orders?overdue=1" tone="danger" icon={AlarmClock} />
                <KpiTile size="slim" label="In progress" value={work.inProgress} href="/work-orders?status=IN_PROGRESS" tone="primary" icon={Wrench} />
                <KpiTile
                    size="slim"
                    label="Checklists to do"
                    value={work.checklists}
                    caption="PPM items not ticked"
                    calm={work.checklists === 0 ? "All ticked" : undefined}
                    href="/work-orders?checklist=open"
                    tone="teal"
                    icon={ListChecks}
                />
            </div>
            {/* Today's tenant visits first: a fixed time with a resident waiting */}
            {work.visitsToday && work.visitsToday.total > 0 && (
                <>
                    <h3 className="mb-2 text-small font-semibold text-ink-2">Today&apos;s visits ({work.visitsToday.total})</h3>
                    <div className="mb-4">
                        <TopList accent="success" empty="" rows={work.visitsToday.rows.map((v) => visitRow(v, tz, true))} />
                    </div>
                </>
            )}
            <h3 className="mb-2 text-small font-semibold text-ink-2">Next by due date</h3>
            <TopList empty="No open work orders assigned to you." rows={work.next.map(woRow)} />
        </WidgetCard>
    );
}

// ---------- Tenant visits (Step 35): same numbers as /appointments?view=… ----------
export async function VisitsToBookWidget() {
    const list = (await company())?.visits?.toBook;
    if (!list) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard title="Visits to book" icon={DoorOpen} iconTone="warning" viewAll={viewAll("/appointments?view=to-book", list.total)}>
            <TopList accent="warning" empty="Every visit has a time." rows={list.rows.map((v) => visitRow(v, tz))} />
        </WidgetCard>
    );
}

export async function TodaysVisitsWidget() {
    const list = (await company())?.visits?.today;
    if (!list) return null;
    const tz = await getTimeZone();
    return (
        <WidgetCard title="Today's visits" icon={DoorOpen} iconTone="success" viewAll={viewAll("/appointments?view=today", list.total)}>
            <TopList accent="success" empty="No tenant visits today." rows={list.rows.map((v) => visitRow(v, tz, true))} />
        </WidgetCard>
    );
}

// ---------- DLP (Step 36) ----------
export async function OverdueDefectsWidget() {
    const d = await company();
    const list = d?.dlp?.overdueDefects;
    if (!d || !list) return null;
    return (
        <WidgetCard title="Overdue defects" icon={Bug} iconTone="danger" viewAll={viewAll("/defects?overdue=1", list.total)}>
            <TopList
                accent="danger"
                rows={list.rows.map((x): TopRow => {
                    // "3 days late" = the API's today − the fix-by date
                    const late = x.targetDate ? daysBetween(x.targetDate, d.today) : 0;
                    return {
                        key: x.id,
                        href: `/defects/${x.id}`,
                        primary: `${x.defectNumber} · ${x.title}`,
                        secondary: [x.vendorName, [x.buildingName, x.unitNumber].filter(Boolean).join(" / ")].filter(Boolean).join(" · "),
                        right: late > 0 ? `${late} day${late === 1 ? "" : "s"} late` : "Overdue",
                        rightTone: "danger",
                    };
                })}
                empty={
                    <WidgetEmpty icon={CircleCheck} tone="success">
                        Contractors are on time
                    </WidgetEmpty>
                }
            />
        </WidgetCard>
    );
}

export async function DefectsByContractorWidget() {
    const list = (await company())?.dlp?.byContractor;
    if (!list) return null;
    const statuses = list.statuses.join(",");
    return (
        <WidgetCard title="Defects with contractors" icon={HardHat} iconTone="indigo" viewAll={viewAll(`/defects?status=${statuses}`, list.total)}>
            <TopList
                accent="indigo"
                empty="No defects waiting on contractors."
                rows={list.rows.map(
                    (c): TopRow => ({
                        key: c.vendorId,
                        href: `/defects?vendorId=${c.vendorId}&status=${statuses}`,
                        primary: c.vendorName,
                        secondary: `${c.open} open`,
                        badge: c.overdue ? { label: `${c.overdue} overdue`, tone: "danger" } : { label: "On time", tone: "success" },
                        accent: c.overdue ? "danger" : undefined,
                    }),
                )}
            />
        </WidgetCard>
    );
}

export async function DlpEndingWidget() {
    const list = (await company())?.dlp?.periods;
    if (!list) return null;
    return (
        <WidgetCard title="DLP ending soon" icon={BadgeCheck} iconTone="warning" viewAll={viewAll("/dlp-periods?alert=ending", list.total)}>
            {/* Ended but not closed: its own link (another filter → never mixed into the total above) */}
            {list.ended > 0 && (
                <div className="mb-3">
                    <KpiTile size="slim" label="Ended, not closed" value={list.ended} caption="Close them once their defects are done" href="/dlp-periods?alert=ended" tone="danger" icon={AlarmClock} />
                </div>
            )}
            <TopList
                accent="warning"
                empty="No DLP period ends in the next 60 days."
                rows={list.rows.map(
                    (p): TopRow => ({
                        key: p.id,
                        href: `/dlp-periods/${p.id}`,
                        primary: `${p.code} · ${p.buildingName}`,
                        secondary: `${p.vendorName} · ${p.openDefects} open defect(s)`,
                        right: p.daysLeft === 0 ? "Ends today" : `In ${p.daysLeft} day${p.daysLeft === 1 ? "" : "s"}`,
                    }),
                )}
            />
        </WidgetCard>
    );
}

// ---------- My requests (scope own: residents, staff) ----------
export async function MyRequestsWidget() {
    const mine = (await own())?.myRequests;
    if (!mine) return null;
    const options = mine.canCreate ? await getWorkRequestFormOptions() : undefined;
    return (
        <WidgetCard title="My requests" icon={ClipboardList} iconTone="indigo" viewAll={{ href: "/work-requests", label: "All my requests" }}>
            <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="min-w-56 flex-1">
                    <KpiTile size="slim" label="Open requests" value={mine.open} caption="Submitted or approved" href="/work-requests?status=SUBMITTED,APPROVED" tone="indigo" icon={Inbox} />
                </div>
                {options && <AddWorkRequestButton options={options} />}
            </div>
            <TopList
                accent="indigo"
                empty="You haven't sent any requests yet."
                rows={mine.latest.map((r) => ({
                    key: r.id,
                    href: `/work-requests/${r.id}`,
                    primary: `${r.requestNumber} · ${r.title}`,
                    badge: { label: WR_STATUS_LABEL[r.status], tone: WR_STATUS_TONE[r.status] },
                    right: formatDate(r.createdAt),
                }))}
            />
        </WidgetCard>
    );
}
