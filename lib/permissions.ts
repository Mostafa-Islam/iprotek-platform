/**
 * File: lib/permissions.ts
 * Purpose: Access-check helpers for the company portal: can(), hasModule(), and filterNav()
 *          to hide menu items the role or the company's subscription doesn't allow.
 *          Modules come from /auth/me (core + active sellable modules, Super Admin portal).
 *          The UI only hides things — the API is the real lock.
 */
import type { CurrentUser } from "@/features/auth/types";
import type { NavItem, NavSection } from "@/types/common";

// Checks if the user's role allows an action, e.g. can(user, "users.edit")
export function can(user: CurrentUser | undefined, permission?: string) {
    if (!permission) return true; // nothing required → allowed
    const permissions = user?.role?.permissions ?? [];
    return permissions.includes("*") || permissions.includes(permission);
}

// Checks if a module is in the company's subscription today, e.g. hasModule(user, "maintenance")
export function hasModule(user: CurrentUser | undefined, module?: string) {
    if (!module) return true; // not tied to a module → allowed
    return (user?.company?.modules ?? []).some((m) => m === module);
}

// One menu item → allowed version of it, or null if it must be hidden
function filterItem(item: NavItem, user: CurrentUser | undefined): NavItem | null {
    // "Soon" items always stay (shown disabled)
    if (item.soon) return item;
    if (!hasModule(user, item.module) || !can(user, item.permission)) return null;
    // A resident-facing page the office doesn't need (they have the full page instead)
    if (item.hideWith && can(user, item.hideWith)) return null;

    // No sub-menu → keep as is
    if (!item.children) return item;

    // Keep only allowed children (permission + module); hide the parent if none are left
    const children = item.children.filter((child) => hasModule(user, child.module) && can(user, child.permission));
    return children.length > 0 ? { ...item, children } : null;
}

// Returns the menu with forbidden items (and empty sections) removed
export function filterNav(sections: NavSection[], user: CurrentUser | undefined): NavSection[] {
    return sections
        .map((section) => ({
            ...section,
            items: section.items.map((item) => filterItem(item, user)).filter((item): item is NavItem => item !== null),
        }))
        .filter((section) => section.items.length > 0);
}
