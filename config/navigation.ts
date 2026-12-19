/**
 * File: config/navigation.ts
 * Purpose: Sidebar menus defined as data — edit here to add/remove/reorder items.
 *          COMPANY_NAV: company portal; every "permission" must exist in config/modules.ts (ALL_PERMISSIONS).
 *          PLATFORM_NAV: iProtek Super Admin portal (platform permissions, config/platform.ts).
 */
import {
    LayoutDashboard, Building2, Users, ShieldCheck, UserCog, Boxes, Wrench, HardHat,
    DoorOpen, Footprints, Settings, ClipboardList, CalendarClock, Package, FileBarChart, History, Truck,
    Building, Gauge, CalendarDays, CalendarCheck, Bug, BadgeCheck, Dumbbell, CalendarRange, CalendarPlus, CalendarHeart,
    UserRoundSearch, FileSignature, FileText, LayoutGrid, UsersRound, Banknote, Landmark, PiggyBank, ReceiptText, FileSpreadsheet, Handshake,
    Megaphone, Newspaper, PartyPopper, Inbox,
    ConciergeBell, ListChecks, ClipboardCheck, Star, ShoppingBag, FileCheck, Crown, CreditCard, CalendarCheck2, Bot, MessageCircleQuestion, MessageCircle,
} from "lucide-react";
import type { NavSection } from "@/types/common";

export const COMPANY_NAV: NavSection[] = [
    // Top link without a section title
    {
        items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
    },

    // Core: shared structure used by all modules
    {
        title: "Core",
        items: [
            {
                // Parent has no permission of its own: it shows if at least one child is allowed
                label: "Locations", href: "/locations", icon: Building2, module: "locations",
                children: [
                    { label: "Buildings", href: "/locations/buildings", permission: "buildings.view" },
                    { label: "Levels", href: "/locations/levels", permission: "levels.view" },
                    { label: "Units", href: "/locations/units", permission: "units.view" },
                ],
            },
        ],
    },

    // Core: people (residents, staff who do the work, portal admins and their roles)
    {
        title: "People",
        items: [
            { label: "Users", href: "/users", icon: Users, module: "users", permission: "residents.view" },
            { label: "Staff", href: "/staff", icon: HardHat, module: "users", permission: "staff.view" },
            { label: "Admins", href: "/admins", icon: UserCog, module: "users", permission: "admins.view" },
            { label: "Roles & Permissions", href: "/roles", icon: ShieldCheck, module: "users", permission: "roles.view" },
            { label: "Ratings", href: "/ratings", icon: Star, module: "users", permission: "ratings.view" }, // Step 43 (core: any module's jobs)
        ],
    },

    // First module (module key "maintenance")
    {
        title: "Asset & Maintenance",
        items: [
            // Categories live in System → Settings → Categories
            { label: "Assets", href: "/assets", icon: Boxes, module: "maintenance", permission: "assets.view" },
            { label: "Work Orders", href: "/work-orders", icon: Wrench, module: "maintenance", permission: "work-orders.view" },
            { label: "Work Requests", href: "/work-requests", icon: ClipboardList, module: "maintenance", permission: "work-requests.view" },
            // Tenant visits (Step 35): the office page (work-orders.view) and the residents' own page (appointments.view —
            // hidden for staff who have the office page, e.g. admins and Auditors who get appointments.view through "*" / every view)
            { label: "Appointments", href: "/appointments", icon: CalendarDays, module: "maintenance", permission: "work-orders.view" },
            { label: "My Appointments", href: "/my-appointments", icon: CalendarCheck, module: "maintenance", permission: "appointments.view", hideWith: "work-orders.view" },
            { label: "Preventive Maintenance", href: "/ppm", icon: CalendarClock, module: "maintenance", permission: "ppm.view" },
            // DLP tracking (Step 36): defects after handover + the contractors' Defect Liability Periods
            { label: "Defects (DLP)", href: "/defects", icon: Bug, module: "maintenance", permission: "defects.view" },
            { label: "DLP Periods", href: "/dlp-periods", icon: BadgeCheck, module: "maintenance", permission: "dlp-periods.view" },
            // Stores are managed in System → Settings → Stores (and linked from the Spare Parts header)
            { label: "Spare Parts", href: "/parts", icon: Package, module: "maintenance", permission: "spare-parts.view" },
            { label: "Vendors", href: "/vendors", icon: Truck, module: "maintenance", permission: "vendors.view" },
        ],
    },

    // Facility Booking (module key "facilities", Step 37): the office pages (facilities.view) and the residents' own pages
    // (bookings.* — hidden for staff who have the office pages, e.g. admins and Auditors who get them through "*" / every view)
    {
        title: "Facility Booking",
        items: [
            { label: "Facilities", href: "/facilities", icon: Dumbbell, module: "facilities", permission: "facilities.view" },
            { label: "Bookings", href: "/bookings", icon: CalendarRange, module: "facilities", permission: "facilities.view" },
            { label: "Book a Facility", href: "/book", icon: CalendarPlus, module: "facilities", permission: "bookings.create", hideWith: "facilities.view" },
            { label: "My Bookings", href: "/my-bookings", icon: CalendarHeart, module: "facilities", permission: "bookings.view", hideWith: "facilities.view" },
        ],
    },

    // Leasing & Contracts (module key "leasing", Step 38): the office pages (leasing.view)
    {
        title: "Leasing & Contracts",
        items: [
            { label: "Pipeline", href: "/leasing", icon: UserRoundSearch, module: "leasing", permission: "leasing.view" },
            { label: "Offers", href: "/leasing/offers", icon: FileSignature, module: "leasing", permission: "leasing.view" },
            { label: "Contracts", href: "/contracts", icon: FileText, module: "leasing", permission: "leasing.view" },
            // Rent (Step 39): its own permission
            { label: "Rent Collection", href: "/rent", icon: Banknote, module: "leasing", permission: "rent.view" },
            { label: "Cheques", href: "/cheques", icon: Landmark, module: "leasing", permission: "rent.view" },
            { label: "Deposits", href: "/deposits", icon: PiggyBank, module: "leasing", permission: "rent.view" },
            // Owner billing (Step 40): its own permission
            { label: "Owner Invoices", href: "/owner-invoices", icon: ReceiptText, module: "leasing", permission: "owner-billing.view" },
            { label: "Owner Statements", href: "/owner-statements", icon: FileSpreadsheet, module: "leasing", permission: "owner-billing.view" },
            { label: "Commissions", href: "/commissions", icon: Handshake, module: "leasing", permission: "owner-billing.view" },
            { label: "Units for Leasing", href: "/leasing/units", icon: LayoutGrid, module: "leasing", permission: "leasing.view" },
            { label: "Owners & Tenants", href: "/leasing/parties", icon: UsersRound, module: "leasing", permission: "leasing.view" },
        ],
    },

    // Communication (module key "communication", Step 42): the office pages and the residents' own pages (community.view —
    // hidden for staff who have the office page, e.g. admins and Auditors who get it through "*" / every view)
    {
        title: "Communication",
        items: [
            { label: "Announcements", href: "/announcements", icon: Megaphone, module: "communication", permission: "announcements.view" },
            { label: "Newsletters", href: "/newsletters", icon: Newspaper, module: "communication", permission: "newsletters.view" },
            { label: "Events", href: "/events", icon: PartyPopper, module: "communication", permission: "events.view" },
            { label: "Messages", href: "/messages", icon: Inbox, module: "communication", permission: "community.view", hideWith: "newsletters.view" },
            { label: "My Events", href: "/my-events", icon: PartyPopper, module: "communication", permission: "community.view", hideWith: "events.view" },
        ],
    },

    // Resident Services (module key "services", Step 43): the office pages and the residents' own pages (my-* — hidden for staff who
    // have the office page, e.g. admins and Auditors who get them through "*" / every view)
    {
        title: "Resident Services",
        items: [
            { label: "Service Requests", href: "/service-requests", icon: ListChecks, module: "services", permission: "service-requests.view" },
            { label: "Services", href: "/services", icon: ConciergeBell, module: "services", permission: "services.view" },
            { label: "Move-in / Move-out", href: "/inspections", icon: ClipboardCheck, module: "services", permission: "inspections.view" },
            { label: "Order a Service", href: "/order-service", icon: ShoppingBag, module: "services", permission: "my-services.create", hideWith: "service-requests.view" },
            { label: "My Services", href: "/my-services", icon: ConciergeBell, module: "services", permission: "my-services.view", hideWith: "service-requests.view" },
            { label: "My Forms", href: "/my-inspections", icon: FileCheck, module: "services", permission: "my-inspections.view", hideWith: "service-requests.view" },
        ],
    },

    // Privileges & Classes (module key "privileges", Step 44): the office pages and the residents' own pages
    {
        title: "Privileges & Classes",
        items: [
            { label: "Privilege Cards", href: "/privileges", icon: Crown, module: "privileges", permission: "privileges.view" },
            { label: "Classes", href: "/classes", icon: CalendarCheck2, module: "privileges", permission: "classes.view" },
            { label: "My Card", href: "/my-card", icon: CreditCard, module: "privileges", permission: "my-privileges.view", hideWith: "privileges.view" },
            { label: "Classes", href: "/my-classes", icon: CalendarCheck2, module: "privileges", permission: "my-privileges.view", hideWith: "classes.view" },
        ],
    },

    // AI Assistant (module key "assistant", Step 44)
    {
        title: "AI Assistant",
        items: [
            { label: "Assistant", href: "/assistant", icon: Bot, module: "assistant", permission: "assistant.view" },
            { label: "Ask", href: "/ask", icon: MessageCircleQuestion, module: "assistant", permission: "my-assistant.view", hideWith: "assistant.view" },
        ],
    },

    // WhatsApp (module key "whatsapp", Step 44)
    {
        title: "WhatsApp",
        items: [{ label: "WhatsApp", href: "/whatsapp", icon: MessageCircle, module: "whatsapp", permission: "whatsapp.view" }],
    },

    // Future modules — shown disabled with "Soon"
    {
        title: "Modules",
        items: [
            { label: "Visitor Management", href: "/visitors", icon: DoorOpen, module: "visitors", soon: true },
            { label: "Patrolling", href: "/patrolling", icon: Footprints, module: "patrolling", soon: true },
        ],
    },

    // System pages
    {
        title: "System",
        items: [
            {
                // Core landing page; the reports themselves belong to their module (Step 27b)
                label: "Reports", href: "/reports", icon: FileBarChart, module: "reports",
                children: [
                    { label: "Overview", href: "/reports", permission: "reports.view" },
                    { label: "Work Orders", href: "/reports/work-orders", permission: "reports.view", module: "maintenance" },
                    { label: "Technicians", href: "/reports/technicians", permission: "reports.view", module: "maintenance" },
                    { label: "PPM Compliance", href: "/reports/ppm", permission: "reports.view", module: "maintenance" },
                    { label: "Assets", href: "/reports/assets", permission: "reports.view", module: "maintenance" },
                    { label: "Spare Parts", href: "/reports/parts", permission: "reports.view", module: "maintenance" },
                    { label: "Work Requests", href: "/reports/work-requests", permission: "reports.view", module: "maintenance" },
                    { label: "Contractor Defects", href: "/reports/defects", permission: "reports.view", module: "maintenance" },
                    { label: "Facility Usage", href: "/reports/facility-usage", permission: "reports.view", module: "facilities" },
                    // Leasing & Contracts (Step 38)
                    { label: "Occupancy & Vacancy", href: "/reports/occupancy", permission: "reports.view", module: "leasing" },
                    { label: "Leases Expiring", href: "/reports/lease-expiry", permission: "reports.view", module: "leasing" },
                    { label: "Leasing Pipeline", href: "/reports/pipeline", permission: "reports.view", module: "leasing" },
                    { label: "Rent Collection", href: "/reports/rent-collection", permission: "reports.view", module: "leasing" },
                    { label: "Arrears Aging", href: "/reports/arrears-aging", permission: "reports.view", module: "leasing" },
                    { label: "Cheque Register", href: "/reports/cheque-register", permission: "reports.view", module: "leasing" },
                    { label: "Deposits Held", href: "/reports/deposits-held", permission: "reports.view", module: "leasing" },
                    { label: "Owner Statements", href: "/reports/owner-statement-summary", permission: "reports.view", module: "leasing" },
                    { label: "Management Fees", href: "/reports/management-fee-income", permission: "reports.view", module: "leasing" },
                    { label: "Commissions", href: "/reports/commissions", permission: "reports.view", module: "leasing" },
                    { label: "Ratings", href: "/reports/ratings", permission: "ratings.view" }, // Step 43 (core)
                    // Privileges & Classes (Step 44)
                    { label: "Card Holders", href: "/reports/card-holders", permission: "reports.view", module: "privileges" },
                    { label: "Offer Redemptions", href: "/reports/offer-redemptions", permission: "reports.view", module: "privileges" },
                    { label: "Class Attendance", href: "/reports/class-attendance", permission: "reports.view", module: "privileges" },
                ],
            },
            { label: "Audit Log", href: "/audit-log", icon: History, module: "audit", permission: "audit-log.view" }, // Step 27
            {
                // Core settings; module pages show only when the company has that module
                label: "Settings", href: "/settings", icon: Settings, module: "settings",
                children: [
                    { label: "Overview", href: "/settings", permission: "settings.view" },
                    { label: "General", href: "/settings/general", permission: "settings.view" },
                    { label: "Categories", href: "/settings/categories", permission: "categories.view", module: "maintenance" },
                    { label: "Work Orders", href: "/settings/work-orders", permission: "settings.view", module: "maintenance" },
                    { label: "Defects", href: "/settings/defects", permission: "settings.view", module: "maintenance" },
                    { label: "Leasing", href: "/settings/leasing", permission: "settings.view", module: "leasing" },
                    { label: "Resident Services", href: "/settings/services", permission: "settings.view", module: "services" }, // Step 43
                    { label: "AI Assistant", href: "/settings/assistant", permission: "settings.view", module: "assistant" }, // Step 44
                    { label: "WhatsApp", href: "/settings/whatsapp", permission: "settings.view", module: "whatsapp" },
                    { label: "Resident App", href: "/settings/resident-app", permission: "settings.view" },
                    { label: "Ratings", href: "/settings/ratings", permission: "settings.view" },
                    { label: "Email", href: "/settings/email", permission: "settings.view" }, // Step 41
                    { label: "Email Log", href: "/settings/email-log", permission: "email-log.view" },
                ],
            },
        ],
    },
];
// iProtek Super Admin portal (dark sidebar). "/platform/super-admins" (platform users) comes later — no link yet.
export const PLATFORM_NAV: { label: string; href: string; icon: typeof Gauge; exact?: boolean }[] = [
    { label: "Overview", href: "/platform", icon: Gauge, exact: true },
    { label: "Companies", href: "/platform/companies", icon: Building },
];
