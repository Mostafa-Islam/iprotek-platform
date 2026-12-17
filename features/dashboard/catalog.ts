/**
 * File: features/dashboard/catalog.ts
 * Purpose: The home dashboard's widgets as plain DATA (core, client-safe — no module code imported), like the
 *          reports catalog: key, title, the module it belongs to, the permissions that unlock it (any of them),
 *          which data scope sees it ("company" = scope all / assigned, "own" = technicians and requesters) and its
 *          size in the grid. The page maps each key to its component (module widgets live in their module).
 *          visibleWidgets() = the widgets a user may see (module in the plan + permission + scope); the API returns
 *          only the sections they may see too, so a widget never causes a 403.
 */
import type { ModuleKey } from "@/config/modules";
import { SELLABLE_MODULES } from "@/config/platform";
import type { CurrentUser } from "@/features/auth/types";
import { can, hasModule } from "@/lib/permissions";

export type WidgetSize = "full" | "wide" | "half" | "third"; // 12 / 8 / 6 / 4 of 12 columns
export type WidgetSkeletonKind = "kpis" | "chart" | "list" | "tiles"; // skeleton in the widget's final shape

export type WidgetInfo = {
    key: string;
    title: string;
    module?: ModuleKey; // hidden without this module
    anyOf?: string[]; // at least one of these permissions
    scope?: "company" | "own"; // company = scope all / assigned; own = scope own
    size: WidgetSize;
    skeleton?: WidgetSkeletonKind; // default "list"
    missingModules?: boolean; // only when the company lacks a sellable module ("Modules" card)
};

// Order = order on the page
export const DASHBOARD_WIDGETS: WidgetInfo[] = [
    // ---------- Asset & Maintenance: company view ----------
    { key: "maintenance-kpis", title: "Asset & Maintenance today", module: "maintenance", scope: "company", size: "full", skeleton: "kpis", anyOf: ["work-orders.view", "ppm.view", "work-requests.approve", "assets.view", "spare-parts.view"] },
    { key: "work-trend", title: "Work orders — last 30 days", module: "maintenance", scope: "company", size: "wide", skeleton: "chart", anyOf: ["work-orders.view"] },
    { key: "overdue-work-orders", title: "Needs attention", module: "maintenance", scope: "company", size: "third", anyOf: ["work-orders.view"] },
    // ---------- Residents: finished jobs to rate (core, Step 43) ----------
    { key: "rate-jobs", title: "How did we do?", scope: "own", size: "full", anyOf: ["ratings.create"] },
    // ---------- Asset & Maintenance: own view ----------
    { key: "my-work", title: "My work", module: "maintenance", scope: "own", size: "half", anyOf: ["work-orders.view"] },
    { key: "my-requests", title: "My requests", module: "maintenance", scope: "own", size: "half", anyOf: ["work-requests.view"] },
    // ---------- Asset & Maintenance: top-5 lists (2 × 2) ----------
    { key: "requests-to-review", title: "Requests waiting for review", module: "maintenance", scope: "company", size: "half", anyOf: ["work-requests.approve"] },
    { key: "ppm-due", title: "PPM due in the next 7 days", module: "maintenance", scope: "company", size: "half", anyOf: ["ppm.view"] },
    { key: "low-stock", title: "Low-stock parts", module: "maintenance", scope: "company", size: "half", anyOf: ["spare-parts.view"] },
    { key: "warranties", title: "Warranties expiring soon", module: "maintenance", scope: "company", size: "half", anyOf: ["assets.view"] },
    // ---------- Asset & Maintenance: tenant visits (Step 35) — the API sends "to book" only with work-orders.edit ----------
    { key: "visits-to-book", title: "Visits to book", module: "maintenance", scope: "company", size: "half", anyOf: ["work-orders.edit"] },
    { key: "visits-today", title: "Today's visits", module: "maintenance", scope: "company", size: "half", anyOf: ["work-orders.view"] },
    // ---------- Asset & Maintenance: DLP tracking (Step 36) ----------
    { key: "defects-overdue", title: "Overdue defects", module: "maintenance", scope: "company", size: "third", anyOf: ["defects.view"] },
    { key: "defects-by-contractor", title: "Defects with contractors", module: "maintenance", scope: "company", size: "third", anyOf: ["defects.view"] },
    { key: "dlp-ending", title: "DLP ending soon", module: "maintenance", scope: "company", size: "third", anyOf: ["dlp-periods.view"] },
    // ---------- Facility Booking (Step 37) — the API sends "to approve" only with facilities.approve ----------
    { key: "bookings-to-approve", title: "Bookings to approve", module: "facilities", scope: "company", size: "half", anyOf: ["facilities.approve"] },
    { key: "bookings-today", title: "Today's bookings", module: "facilities", scope: "company", size: "half", anyOf: ["facilities.view"] },
    { key: "my-bookings", title: "My bookings", module: "facilities", scope: "own", size: "half", anyOf: ["bookings.view"] },
    { key: "arrears-blocks", title: "Blocked for overdue rent", module: "facilities", scope: "company", size: "third", anyOf: ["facilities.view"] }, // Step 40
    // ---------- Resident Services + ratings (Step 43) ----------
    { key: "services-to-approve", title: "Service requests to approve", module: "services", scope: "company", size: "half", anyOf: ["service-requests.approve"] },
    { key: "services-today", title: "Today's services", module: "services", size: "half", anyOf: ["service-requests.view"] }, // technicians too: theirs
    { key: "open-forms", title: "Open move-in / move-out forms", module: "services", scope: "company", size: "half", anyOf: ["inspections.view"] },
    { key: "low-ratings", title: "Low ratings", scope: "company", size: "half", anyOf: ["ratings.view"] },
    { key: "my-services", title: "My services", module: "services", scope: "own", size: "half", anyOf: ["my-services.view"] },
    // ---------- Leasing & Contracts (Step 38) — the API sends each section only with its permission ----------
    { key: "leases-expiring", title: "Leases expiring", module: "leasing", scope: "company", size: "wide", anyOf: ["leasing.view"] },
    { key: "leasing-units", title: "Units for leasing", module: "leasing", scope: "company", size: "third", skeleton: "tiles", anyOf: ["leasing.view"] },
    { key: "offers-to-approve", title: "Offers to approve", module: "leasing", scope: "company", size: "half", anyOf: ["leasing.approve"] },
    // Rent, cheques, deposits (Step 39)
    { key: "overdue-rent", title: "Overdue rent", module: "leasing", scope: "company", size: "wide", anyOf: ["rent.view"] },
    { key: "bounced-cheques", title: "Bounced cheques", module: "leasing", scope: "company", size: "third", anyOf: ["rent.view"] },
    { key: "cheques-to-deposit", title: "Cheques to deposit", module: "leasing", scope: "company", size: "half", anyOf: ["rent.view"] },
    { key: "deposits-to-refund", title: "Deposits to refund", module: "leasing", scope: "company", size: "half", anyOf: ["rent.view"] },
    // Owner invoices and commissions (Step 40)
    { key: "owner-invoices-to-issue", title: "Owner invoices to issue", module: "leasing", scope: "company", size: "third", anyOf: ["owner-billing.view"] },
    { key: "owner-invoices-unpaid", title: "Unpaid owner invoices", module: "leasing", scope: "company", size: "third", anyOf: ["owner-billing.view"] },
    { key: "commissions-due", title: "Commissions to pay", module: "leasing", scope: "company", size: "third", anyOf: ["owner-billing.view"] },
    // ---------- Core (buildings, units and occupancy are in the hero) ----------
    { key: "activity", title: "Recent activity", size: "wide", anyOf: ["audit-log.view"] },
    { key: "people", title: "People", size: "third", skeleton: "tiles", anyOf: ["residents.view", "staff.view"] },
    // Personal documents: the API sends the section only with residents.view too (the numbers link to the residents list)
    { key: "documents", title: "Documents expiring", size: "half", anyOf: ["resident-documents.view"] },
    { key: "modules", title: "Modules", size: "third", anyOf: ["settings.view"], missingModules: true },
];

// Sellable modules that are ready but not in the company's plan ("Modules" card)
export function missingModules(user: CurrentUser | undefined) {
    return SELLABLE_MODULES.filter((m) => m.built && !hasModule(user, m.key));
}

// The widgets this user may see
export function visibleWidgets(user: CurrentUser | undefined): WidgetInfo[] {
    const scope = user?.role?.scope === "own" ? "own" : "company";
    return DASHBOARD_WIDGETS.filter(
        (w) =>
            hasModule(user, w.module) &&
            (!w.anyOf || w.anyOf.some((p) => can(user, p))) &&
            (!w.scope || w.scope === scope) &&
            (!w.missingModules || missingModules(user).length > 0),
    );
}
