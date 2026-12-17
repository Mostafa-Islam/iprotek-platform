/**
 * File: app/(company)/dashboard/page.tsx
 * URL: /dashboard  ("/" redirects here)
 * Purpose: Home page, built for each user's role, modules and data scope:
 *          - hero banner (greeting, company, weather chip, live date / time, Buildings / Units / Occupancy)
 *          - residents of a company with the Communication module (Step 42) see the Welcome home instead of the banner: logo,
 *            greeting, announcements, upcoming events (features/communication)
 *          - quick actions (by permission and module — features/dashboard/quick-actions.ts)
 *          - the widgets: data in the core catalog (features/dashboard/catalog.ts); THIS page maps each key to its
 *            component (core widgets and the module's own widgets — module data loads only when the company has the
 *            module, §3.1-7).
 *          Each widget sits in its own <Suspense> with a skeleton in its final shape, so a slow one never blocks the
 *          others; a widget whose section the API leaves out renders nothing. Nobody sees company-wide numbers with
 *          scope "own". No widget at all → "Nothing to show yet".
 */
import { Suspense } from "react";
import { LayoutDashboard } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import { getCurrentUser, getTimeZone } from "@/features/auth/data";
import ResidentWelcome from "@/features/communication/components/resident-welcome";
import { getMyCommunity } from "@/features/communication/data";
import { visibleWidgets } from "@/features/dashboard/catalog";
import { ActivityWidget, DocumentsWidget, ModulesWidget, PeopleWidget } from "@/features/dashboard/components/core-widgets";
import DashboardHero from "@/features/dashboard/components/dashboard-hero";
import { ArrearsBlocksWidget, BookingsToApproveWidget, MyBookingsWidget, TodaysBookingsWidget } from "@/features/facilities/dashboard/components/facility-widgets";
import { LeasesExpiringWidget, LeasingUnitsWidget, OffersToApproveWidget } from "@/features/leasing/dashboard/components/leasing-widgets";
import { CommissionsDueWidget, InvoicesToIssueWidget, UnpaidOwnerInvoicesWidget } from "@/features/leasing/dashboard/components/owner-billing-widgets";
import { BouncedChequesWidget, ChequesToDepositWidget, DepositsToRefundWidget, OverdueRentWidget } from "@/features/leasing/dashboard/components/rent-widgets";
import { LowRatingsWidget, RateJobsWidget } from "@/features/ratings/components/rating-widgets";
import { MyServicesWidget, OpenFormsWidget, ServicesToApproveWidget, TodaysServicesWidget } from "@/features/services/dashboard/components/service-widgets";
import QuickActions from "@/features/dashboard/components/quick-actions";
import { SIZE_CLASS, WidgetSkeleton } from "@/features/dashboard/components/widget-card";
import {
    DefectsByContractorWidget,
    DlpEndingWidget,
    LowStockWidget,
    OverdueDefectsWidget,
    MaintenanceKpisWidget,
    MyRequestsWidget,
    MyWorkWidget,
    OverdueWidget,
    PpmDueWidget,
    ReviewWidget,
    TodaysVisitsWidget,
    TrendWidget,
    VisitsToBookWidget,
    WarrantyWidget,
} from "@/features/maintenance/dashboard/components/maintenance-widgets";
import { can, hasModule } from "@/lib/permissions";
import { cn } from "@/lib/utils";

// Catalog key → component (core here, module widgets from their module)
const WIDGETS: Record<string, () => Promise<React.ReactNode>> = {
    "maintenance-kpis": MaintenanceKpisWidget,
    "work-trend": TrendWidget,
    "overdue-work-orders": OverdueWidget,
    "my-work": MyWorkWidget,
    "my-requests": MyRequestsWidget,
    "requests-to-review": ReviewWidget,
    "ppm-due": PpmDueWidget,
    "low-stock": LowStockWidget,
    warranties: WarrantyWidget,
    "visits-to-book": VisitsToBookWidget,
    "visits-today": TodaysVisitsWidget,
    "defects-overdue": OverdueDefectsWidget,
    "defects-by-contractor": DefectsByContractorWidget,
    "dlp-ending": DlpEndingWidget,
    // Facility Booking (Step 37)
    "bookings-to-approve": BookingsToApproveWidget,
    "bookings-today": TodaysBookingsWidget,
    "my-bookings": MyBookingsWidget,
    "arrears-blocks": ArrearsBlocksWidget, // Step 40
    // Leasing & Contracts (Step 38)
    "leases-expiring": LeasesExpiringWidget,
    "leasing-units": LeasingUnitsWidget,
    "offers-to-approve": OffersToApproveWidget,
    "overdue-rent": OverdueRentWidget, // Step 39
    "bounced-cheques": BouncedChequesWidget,
    "cheques-to-deposit": ChequesToDepositWidget,
    "deposits-to-refund": DepositsToRefundWidget,
    "owner-invoices-to-issue": InvoicesToIssueWidget, // Step 40
    "owner-invoices-unpaid": UnpaidOwnerInvoicesWidget,
    "commissions-due": CommissionsDueWidget,
    // Resident Services + ratings (Step 43)
    "services-to-approve": ServicesToApproveWidget,
    "services-today": TodaysServicesWidget,
    "open-forms": OpenFormsWidget,
    "my-services": MyServicesWidget,
    "low-ratings": LowRatingsWidget,
    "rate-jobs": RateJobsWidget,
    activity: ActivityWidget,
    people: PeopleWidget,
    documents: DocumentsWidget,
    modules: ModulesWidget,
};

// Page shell: the user and every API call are read inside <Suspense> (Cache Components)
export default function DashboardPage() {
    return (
        <Suspense fallback={<div className="h-44 animate-pulse rounded-hero bg-primary-100" aria-hidden />}>
            <Dashboard />
        </Suspense>
    );
}

// Hero + quick actions + the widgets this user may see
async function Dashboard() {
    const [user, tz] = await Promise.all([getCurrentUser(), getTimeZone()]);
    const widgets = visibleWidgets(user).filter((w) => WIDGETS[w.key]);
    // Only logins that may be a resident ask for it; resident null (e.g. a staff member) → the normal banner
    const asksCommunity = user?.role?.scope === "own" && hasModule(user, "communication") && can(user, "community.view");
    const community = asksCommunity ? await getMyCommunity() : undefined;

    return (
        <div className="space-y-5">
            {community?.resident ? <ResidentWelcome home={community} canAnswer={can(user, "community.edit")} /> : <DashboardHero user={user} tz={tz} />}
            <QuickActions user={user} />

            {widgets.length === 0 ? (
                <EmptyState icon={LayoutDashboard} title="Nothing to show yet" description="Ask your admin for access to the pages you need." />
            ) : (
                <div className="grid grid-cols-12 gap-4">
                    {widgets.map((w) => {
                        const Widget = WIDGETS[w.key];
                        return (
                            // Each widget streams in on its own
                            <Suspense key={w.key} fallback={<WidgetSkeleton size={w.size} kind={w.skeleton} />}>
                                <div className={cn("col-span-12 empty:hidden", SIZE_CLASS[w.size])}>
                                    <Widget />
                                </div>
                            </Suspense>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
