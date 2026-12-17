/**
 * File: features/dashboard/quick-actions.ts
 * Purpose: Quick actions under the dashboard hero, as plain DATA (core, client-safe — links only, no module code):
 *          each needs its module (if any) and its permission. "?new=1" opens the list page's Add form there (the page
 *          checks the permission again and removes "new" from the URL when the form closes). hideWith = hidden when the
 *          user ALSO has that permission (the residents' "Book a facility" for office users, like the sidebar).
 */
import { BarChart3, Bug, CalendarPlus, ClipboardList, ConciergeBell, FilePlus2, Megaphone, Package, UserRoundSearch, Wrench, type LucideIcon } from "lucide-react";
import type { ModuleKey } from "@/config/modules";
import type { CurrentUser } from "@/features/auth/types";
import { can, hasModule } from "@/lib/permissions";

export type QuickAction = { key: string; label: string; href: string; icon: LucideIcon; module?: ModuleKey; permission: string; hideWith?: string };

export const QUICK_ACTIONS: QuickAction[] = [
    { key: "new-work-order", label: "New work order", href: "/work-orders?new=1", icon: Wrench, module: "maintenance", permission: "work-orders.create" },
    { key: "new-request", label: "New request", href: "/work-requests?new=1", icon: ClipboardList, module: "maintenance", permission: "work-requests.create" },
    { key: "add-asset", label: "Add asset", href: "/assets?new=1", icon: Package, module: "maintenance", permission: "assets.create" },
    { key: "report-defect", label: "Report a defect", href: "/defects?new=1", icon: Bug, module: "maintenance", permission: "defects.create" }, // Step 36
    // Step 37: the office books for a resident (opens the dialog on /bookings); residents book themselves
    { key: "book-for-resident", label: "Book a facility", href: "/bookings?new=1", icon: CalendarPlus, module: "facilities", permission: "facilities.create" },
    { key: "book-facility", label: "Book a facility", href: "/book", icon: CalendarPlus, module: "facilities", permission: "bookings.create", hideWith: "facilities.create" },
    // Step 38: open the Add forms of the pipeline and the contracts list
    { key: "new-enquiry", label: "New enquiry", href: "/leasing?new=1", icon: UserRoundSearch, module: "leasing", permission: "leasing.create" },
    { key: "new-contract", label: "New contract", href: "/contracts?new=1", icon: FilePlus2, module: "leasing", permission: "leasing.create" },
    { key: "new-announcement", label: "New announcement", href: "/announcements?new=1", icon: Megaphone, module: "communication", permission: "announcements.create" }, // Step 42
    // Step 43: the office orders for a resident; residents order themselves
    { key: "order-for-resident", label: "Order a service", href: "/service-requests?new=1", icon: ConciergeBell, module: "services", permission: "service-requests.create" },
    { key: "order-service", label: "Order a service", href: "/order-service", icon: ConciergeBell, module: "services", permission: "my-services.create", hideWith: "service-requests.create" },
    { key: "reports", label: "Reports", href: "/reports", icon: BarChart3, permission: "reports.view" },
];

// The quick actions this user may use
export function visibleQuickActions(user: CurrentUser | undefined): QuickAction[] {
    return QUICK_ACTIONS.filter((a) => hasModule(user, a.module) && can(user, a.permission) && !(a.hideWith && can(user, a.hideWith)));
}
