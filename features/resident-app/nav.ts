/**
 * File: features/resident-app/nav.ts
 * Purpose: The menu of the resident app as data (Step 44): the bottom bar (5 tabs), the "Book" page and the "More" page. A tab shows when at
 *          least one of its entries is allowed (module + permission, like the sidebar). Pure → nav.test.mts.
 */
import type { TextKey } from "../../i18n/index.ts";

export type ResidentLink = { label: TextKey; text?: TextKey; href: string; module?: string; permission?: string; icon: string };
export type ResidentTab = { label: TextKey; href: string; icon: string; entries: ResidentLink[]; owns: string[] }; // owns = pages that light the tab

export const BOOK_LINKS: ResidentLink[] = [
    { label: "book.facilities", text: "book.facilitiesText", href: "/book", module: "facilities", permission: "bookings.create", icon: "dumbbell" },
    { label: "book.services", text: "book.servicesText", href: "/order-service", module: "services", permission: "my-services.create", icon: "bell" },
    { label: "book.classes", text: "book.classesText", href: "/my-classes", module: "privileges", permission: "my-privileges.view", icon: "calendar" },
    { label: "book.myBookings", href: "/my-bookings", module: "facilities", permission: "bookings.view", icon: "heart" },
    { label: "book.myServices", href: "/my-services", module: "services", permission: "my-services.view", icon: "list" },
];

export const MORE_LINKS: ResidentLink[] = [
    { label: "more.visits", href: "/my-appointments", module: "maintenance", permission: "appointments.view", icon: "calendar" },
    { label: "more.events", href: "/my-events", module: "communication", permission: "community.view", icon: "party" },
    { label: "more.forms", href: "/my-inspections", module: "services", permission: "my-inspections.view", icon: "file" },
    { label: "chat.title", href: "/ask", module: "assistant", permission: "my-assistant.view", icon: "bot" },
    { label: "notify.settings", href: "/notification-settings", icon: "settings" },
];

export const TABS: ResidentTab[] = [
    { label: "nav.home", href: "/dashboard", icon: "home", entries: [], owns: ["/dashboard"] },
    { label: "nav.requests", href: "/work-requests", icon: "wrench", entries: [{ label: "nav.requests", href: "/work-requests", module: "maintenance", permission: "work-requests.view", icon: "wrench" }], owns: ["/work-requests", "/my-appointments"] },
    { label: "nav.book", href: "/booking", icon: "calendar", entries: BOOK_LINKS, owns: ["/booking", "/book", "/my-bookings", "/order-service", "/my-services", "/my-classes"] },
    { label: "nav.card", href: "/my-card", icon: "card", entries: [{ label: "nav.card", href: "/my-card", module: "privileges", permission: "my-privileges.view", icon: "card" }], owns: ["/my-card"] },
    { label: "nav.messages", href: "/messages", icon: "inbox", entries: [{ label: "nav.messages", href: "/messages", module: "communication", permission: "community.view", icon: "inbox" }], owns: ["/messages", "/ask"] },
    { label: "nav.more", href: "/more", icon: "menu", entries: [], owns: ["/more", "/my-events", "/my-inspections", "/notifications", "/notification-settings"] },
];

type Who = { modules: string[]; permissions: string[] };
export const allowed = (link: ResidentLink, who: Who) => (!link.module || who.modules.includes(link.module)) && (!link.permission || who.permissions.includes("*") || who.permissions.includes(link.permission));

export const tabsFor = (who: Who) => TABS.filter((t) => t.entries.length === 0 || t.entries.some((e) => allowed(e, who)));

// "/book/123" belongs to "Book", "/booking" too; the longest match wins
export function activeTab(pathname: string): string | undefined {
    const matches = TABS.flatMap((t) => t.owns.map((o) => ({ href: t.href, o }))).filter(({ o }) => pathname === o || pathname.startsWith(`${o}/`));
    return matches.sort((a, b) => b.o.length - a.o.length)[0]?.href;
}
