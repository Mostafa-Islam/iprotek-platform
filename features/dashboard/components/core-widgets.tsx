/**
 * File: features/dashboard/components/core-widgets.tsx
 * Purpose: The core widgets of the home dashboard (async server components, each inside its own <Suspense>):
 *          People, Recent activity (audit log without logins), Documents expiring (resident documents, Step 34),
 *          Modules (sellable modules not in the plan).
 *          Buildings, units and occupancy are in the hero (dashboard-hero.tsx). They read the cached
 *          GET /dashboard/core; a missing section (no permission) → the widget renders nothing.
 *          Every number links to the list it counts (same filter → same number).
 */
import Link from "next/link";
import {
    ArrowRightLeft,
    Boxes,
    Download,
    FileWarning,
    FileDown,
    FileUp,
    HardHat,
    History,
    KeyRound,
    LifeBuoy,
    LogIn,
    Package,
    Pencil,
    Plus,
    Repeat,
    Trash2,
    UserPlus,
    Users,
    X,
    type LucideIcon,
} from "lucide-react";
import { ACTION_LABEL, ACTOR_TYPE_LABEL, displayActorName, entityHref } from "@/features/audit-log/labels";
import type { AuditAction, AuditRow } from "@/features/audit-log/types";
import { getCurrentUser, getTimeZone } from "@/features/auth/data";
import { formatDateTime, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { missingModules } from "../catalog";
import { getCoreDashboard } from "../data";
import { KpiTile, TopList, WidgetCard, WidgetEmpty } from "./widget-card";

// ---------- People (residents.view / staff.view) ----------
export async function PeopleWidget() {
    const { people } = await getCoreDashboard();
    if (!people) return null;
    return (
        <WidgetCard title="People" icon={Users} iconTone="purple">
            <div className="grid gap-3">
                {people.activeResidents !== null && (
                    <KpiTile size="slim" label="Active residents" value={people.activeResidents} href="/users?status=ACTIVE" tone="purple" icon={Users} />
                )}
                {people.activeStaff !== null && <KpiTile size="slim" label="Active staff" value={people.activeStaff} href="/staff?status=ACTIVE" tone="teal" icon={HardHat} />}
            </div>
        </WidgetCard>
    );
}

// ---------- Documents expiring (residents.view + resident-documents.view) ----------

// Same labels as features/users/types.ts DOCUMENT_KIND_LABEL (core features never import each other — a small copy)
const DOCUMENT_KIND: Record<string, string> = { QID: "QID", PASSPORT: "Passport", LEASE_CONTRACT: "Lease contract" };

export async function DocumentsWidget() {
    const { documents } = await getCoreDashboard();
    if (!documents) return null;
    const allGood = documents.expired === 0 && documents.expiring === 0;
    return (
        <WidgetCard title="Documents expiring" icon={FileWarning} iconTone="warning">
            {/* Residents with an alert — each number opens the residents list filtered the same way by the API */}
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <KpiTile size="slim" label="Residents with expired documents" value={documents.expired} calm={documents.expired === 0 ? "None expired" : undefined} href="/users?documents=expired" tone="danger" icon={FileWarning} />
                <KpiTile size="slim" label="Expiring in 30 days" value={documents.expiring} calm={documents.expiring === 0 ? "Nothing due" : undefined} href="/users?documents=expiring" tone="warning" icon={FileWarning} />
            </div>
            <TopList
                accent="warning"
                empty={allGood ? <WidgetEmpty tone="success">All QIDs, passports and leases are valid.</WidgetEmpty> : "No documents to show."}
                rows={documents.top.map((d) => ({
                    key: d.documentId,
                    href: `/users/${d.residentId}?tab=documents`,
                    primary: `${d.residentName} · ${DOCUMENT_KIND[d.kind] ?? d.kind}`,
                    secondary: d.unitNumber,
                    right: d.expiryDays < 0 ? `Expired ${-d.expiryDays} day${d.expiryDays === -1 ? "" : "s"} ago` : d.expiryDays === 0 ? "Expires today" : `In ${d.expiryDays} day${d.expiryDays === 1 ? "" : "s"}`,
                    rightTone: d.alert === "expired" ? ("danger" as const) : undefined,
                    accent: d.alert === "expired" ? ("danger" as const) : ("warning" as const),
                }))}
            />
        </WidgetCard>
    );
}

// ---------- Recent activity (audit-log.view): the last 10 rows without logins ----------

// Action → icon + circle colour (created = success, updated = primary, deleted = danger, status = warning)
const ACTION_ICON: Record<AuditAction, { icon: LucideIcon; tone: string }> = {
    CREATE: { icon: Plus, tone: "bg-success-soft text-success" },
    UPDATE: { icon: Pencil, tone: "bg-primary-50 text-primary-600" },
    DELETE: { icon: Trash2, tone: "bg-danger-soft text-danger" },
    STATUS_CHANGE: { icon: ArrowRightLeft, tone: "bg-warning-soft text-warning" },
    ASSIGN: { icon: UserPlus, tone: "bg-indigo-soft text-indigo" },
    CONVERT: { icon: Repeat, tone: "bg-purple-soft text-purple" },
    REJECT: { icon: X, tone: "bg-danger-soft text-danger" },
    STOCK_MOVEMENT: { icon: Package, tone: "bg-teal-soft text-teal" },
    IMPORT: { icon: FileUp, tone: "bg-primary-50 text-primary-600" },
    EXPORT: { icon: FileDown, tone: "bg-primary-50 text-primary-600" },
    LOGIN: { icon: LogIn, tone: "bg-bg text-ink-3" },
    PORTAL_ACCESS: { icon: KeyRound, tone: "bg-indigo-soft text-indigo" },
    SUPPORT_VISIT: { icon: LifeBuoy, tone: "bg-support text-support-ink" },
    DOWNLOAD: { icon: Download, tone: "bg-bg text-ink-3" },
};
// Anything done during an iProtek support visit → amber circle
const SUPPORT_TONE = "bg-support text-support-ink";

export async function ActivityWidget() {
    const [{ activity }, tz] = await Promise.all([getCoreDashboard(), getTimeZone()]);
    if (!activity) return null;
    const now = new Date();
    return (
        // No count on the link: the audit log page also lists logins
        <WidgetCard title="Recent activity" icon={History} viewAll={{ href: "/audit-log", label: "Open audit log" }}>
            {activity.rows.length === 0 ? (
                <WidgetEmpty icon={History}>No activity recorded yet.</WidgetEmpty>
            ) : (
                <ul className="divide-y divide-border">
                    {activity.rows.map((r) => (
                        <ActivityRow key={r.id} row={r} tz={tz} now={now} />
                    ))}
                </ul>
            )}
        </WidgetCard>
    );
}

function ActivityRow({ row, tz, now }: { row: AuditRow; tz: string; now: Date }) {
    const { icon: Icon, tone } = ACTION_ICON[row.action] ?? ACTION_ICON.UPDATE;
    const support = row.actorType === "SUPPORT";
    return (
        <li>
            <Link href={entityHref(row.entityType, row.entityId) ?? "/audit-log"} className="flex items-center gap-3 rounded-control px-1 py-2.5 transition-colors hover:bg-primary-50/50">
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", support ? SUPPORT_TONE : tone)} title={ACTION_LABEL[row.action]}>
                    <Icon className="size-4" aria-hidden />
                    <span className="sr-only">{ACTION_LABEL[row.action]}</span>
                </span>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-small font-medium text-ink">{row.summary}</p>
                    <p className="truncate text-caption text-ink-3">
                        {displayActorName(row.actorName, row.actorType)} · {ACTOR_TYPE_LABEL[row.actorType]}
                    </p>
                </div>
                {/* Relative time; the full time in the tooltip */}
                <time dateTime={row.createdAt} title={formatDateTime(row.createdAt, tz)} className="text-caption whitespace-nowrap text-ink-3 tabular-nums">
                    {timeAgo(row.createdAt, now, tz)}
                </time>
            </Link>
        </li>
    );
}

// ---------- Modules not in the plan (settings.view) ----------
export async function ModulesWidget() {
    const missing = missingModules(await getCurrentUser());
    if (missing.length === 0) return null;
    return (
        <WidgetCard title="Modules" icon={Boxes} iconTone="indigo">
            <ul className="space-y-2">
                {missing.map((m) => (
                    <li key={m.key} className="rounded-control border border-dashed border-border-strong px-3 py-2">
                        <p className="text-small font-medium text-ink">{m.label}</p>
                        <p className="text-caption text-ink-3">Not in your plan — contact iProtek to add it.</p>
                    </li>
                ))}
            </ul>
        </WidgetCard>
    );
}
