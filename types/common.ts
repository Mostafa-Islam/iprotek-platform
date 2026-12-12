// Shared TypeScript types used across the app (status, sidebar menu item/section shapes).
import type { LucideIcon } from "lucide-react";
import type { ModuleKey } from "@/config/modules";

// Generic status used by buildings, units, users, etc.
export type Status = "active" | "inactive";

// One item in the sidebar menu
export type NavItem = {
    label: string;           // text shown in the menu
    href: string;            // URL it opens
    icon: LucideIcon;        // icon from lucide-react
    module?: ModuleKey;      // module it belongs to (hidden if not in the company's plan)
    permission?: string;     // permission needed to see it, e.g. "users.view"
    hideWith?: string;       // hidden when the user ALSO has this one (e.g. "My Appointments" for staff who have the office page)
    soon?: boolean;          // true = greyed out with a "Soon" badge
    children?: {             // optional sub-menu
        label: string;
        href: string;
        permission?: string;
        module?: ModuleKey;  // child of a core item that belongs to a module (e.g. Settings → Work Orders)
    }[];
};

// A group of menu items with an optional title (e.g. "CORE")
export type NavSection = {
    title?: string;
    items: NavItem[];
};