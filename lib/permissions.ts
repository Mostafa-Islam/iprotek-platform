// Access-check helpers: can(), hasModule(), and filterNav() to hide what the role/plan doesn't allow.
import type { NavSection } from "@/types/common";
import type { Session } from "./mock-session";

// Checks if the user's role allows an action, e.g. can(session, "users.edit")
export function can(session: Session, permission?: string) {
    if (!permission) return true; // nothing required → allowed
    return session.permissions.includes("*") || session.permissions.includes(permission);
}

// Checks if a module is enabled in the company's plan, e.g. hasModule(session, "assets")
export function hasModule(session: Session, module?: string) {
    if (!module) return true; // not tied to a module → allowed
    return session.company.modules.includes(module as Session["company"]["modules"][number]);
}

// Returns the menu with forbidden items removed
export function filterNav(sections: NavSection[], session: Session): NavSection[] {
    return sections
        // Keep only allowed items in each section ("soon" items always stay)
        .map((section) => ({
            ...section,
            items: section.items.filter(
                (item) => item.soon || (hasModule(session, item.module) && can(session, item.permission))
            ),
        }))
        // Remove sections that became empty
        .filter((section) => section.items.length > 0);
}