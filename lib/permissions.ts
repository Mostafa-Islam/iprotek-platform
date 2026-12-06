/**
 * File: lib/permissions.ts
 * Purpose: Access-check helpers: can(), hasModule(), and filterNav()
 *          to hide menu items the role or the company plan doesn't allow.
 */
import type { NavItem, NavSection } from "@/types/common";
import type { Session } from "./mock-session";

// Checks if the user's role allows an action, e.g. can(session, "users.edit")
export function can(session: Session, permission?: string) {
    if (!permission) return true; // nothing required → allowed
    return session.permissions.includes("*") || session.permissions.includes(permission);
}

// Checks if a module is enabled in the company's plan, e.g. hasModule(session, "maintenance")
export function hasModule(session: Session, module?: string) {
    if (!module) return true; // not tied to a module → allowed
    return session.company.modules.includes(module as Session["company"]["modules"][number]);
}

// One menu item → allowed version of it, or null if it must be hidden
function filterItem(item: NavItem, session: Session): NavItem | null {
    // "Soon" items always stay (shown disabled)
    if (item.soon) return item;
    if (!hasModule(session, item.module) || !can(session, item.permission)) return null;

    // No sub-menu → keep as is
    if (!item.children) return item;

    // Keep only allowed children (permission + module); hide the parent if none are left
    const children = item.children.filter((child) => hasModule(session, child.module) && can(session, child.permission));
    return children.length > 0 ? { ...item, children } : null;
}

// Returns the menu with forbidden items (and empty sections) removed
export function filterNav(sections: NavSection[], session: Session): NavSection[] {
    return sections
        .map((section) => ({
            ...section,
            items: section.items.map((item) => filterItem(item, session)).filter((item): item is NavItem => item !== null),
        }))
        .filter((section) => section.items.length > 0);
}