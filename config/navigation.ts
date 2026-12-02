// Company portal sidebar menu defined as data — edit here to add/remove/reorder menu items.
import {
    LayoutDashboard, Building2, Users, ShieldCheck, UserCog, Boxes, Wrench,
    CalendarClock, Package, DoorOpen, Footprints, Home, FileBarChart, History, Settings,
} from "lucide-react";
import type { NavSection } from "@/types/common";

export const COMPANY_NAV: NavSection[] = [
    // Top link without a section title
    {
        items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
    },

    // Shared structure used by all modules
    {
        title: "Core",
        items: [
            {
                // Has children → expandable sub-menu
                label: "Locations", href: "/locations", icon: Building2, module: "locations", permission: "locations.view",
                children: [
                    { label: "Buildings", href: "/locations/buildings" },
                    { label: "Levels", href: "/locations/levels" },
                    { label: "Units", href: "/locations/units" },
                ],
            },
            { label: "Users", href: "/users", icon: Users, module: "users", permission: "users.view" },
            { label: "Roles & Permissions", href: "/roles", icon: ShieldCheck, module: "users", permission: "roles.view" },
            { label: "Admins", href: "/admins", icon: UserCog, module: "users", permission: "admins.view" },
        ],
    },

    // First module
    {
        title: "Asset & Maintenance",
        items: [
            { label: "Assets", href: "/assets", icon: Boxes, module: "assets", permission: "assets.view" },
            { label: "Work Orders", href: "/work-orders", icon: Wrench, module: "maintenance", permission: "work-orders.view" },
            { label: "Preventive Maintenance", href: "/ppm", icon: CalendarClock, module: "maintenance", permission: "ppm.view" },
            { label: "Spare Parts", href: "/spare-parts", icon: Package, module: "maintenance", permission: "spare-parts.view" },
        ],
    },

    // Future modules — shown disabled with "Soon"
    {
        title: "Modules",
        items: [
            { label: "Visitor Management", href: "/visitors", icon: DoorOpen, module: "visitors", soon: true },
            { label: "Patrolling", href: "/patrolling", icon: Footprints, module: "patrolling", soon: true },
            { label: "Tenant Management", href: "/tenants", icon: Home, module: "tenants", soon: true },
        ],
    },

    // System pages
    {
        title: "System",
        items: [
            { label: "Reports", href: "/reports", icon: FileBarChart, module: "reports", permission: "reports.view" },
            { label: "Audit Log", href: "/audit-log", icon: History, module: "audit", permission: "audit.view" },
            { label: "Settings", href: "/settings", icon: Settings }, // no module/permission → always visible
        ],
    },
];