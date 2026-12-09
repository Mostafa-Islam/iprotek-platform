"use client";
/**
 * File: components/layout/topbar.tsx
 * Purpose: Top header bar — collapse button, breadcrumb from the URL,
 *          notifications, and the logged-in user box (passed in from the layout).
 *          Shared by the company portal and the Super Admin portal (homeHref = the portal's home).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronRight, Home, PanelLeft } from "lucide-react";

type TopbarProps = {
    userMenu?: React.ReactNode;   // real logged-in user + logout (server component from the layout)
    onToggle: () => void;         // collapses/expands the sidebar
    homeHref?: string;            // 🏠 link (company portal: /dashboard, Super Admin portal: /platform)
};

// Turns a URL part into a label: "audit-log" → "Audit Log"; record ids (UUIDs) → "Details"
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const format = (s: string) => (UUID.test(s) ? "Details" : s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));

export default function Topbar({ userMenu, onToggle, homeHref = "/dashboard" }: TopbarProps) {
    // "/locations/units" → ["locations", "units"] for the breadcrumb
    const pathname = usePathname();
    const segments = pathname.split("/").filter(Boolean);

    return (
        // Sticky header, slightly transparent with blur
        <header className="sticky top-0 z-20 flex h-topbar items-center gap-4 border-b border-border bg-surface/90 px-6 backdrop-blur">
            {/* Sidebar collapse button */}
            <button type="button" onClick={onToggle} aria-label="Toggle sidebar" className="rounded-control p-2 text-ink-2 hover:bg-primary-50">
                <PanelLeft className="size-5" />
            </button>

            {/* Breadcrumb: 🏠 > Locations > Units */}
            <nav className="flex items-center gap-1.5 text-small text-ink-3">
                <Link href={homeHref} aria-label="Home" className="hover:text-primary-700">
                    <Home className="size-4" />
                </Link>
                {segments.map((seg, i) => (
                    // index in the key: two parts of the URL can have the same text
                    <span key={`${i}-${seg}`} className="flex items-center gap-1.5">
                        {/* Arrow flips for Arabic */}
                        <ChevronRight className="size-3.5 rtl:rotate-180" />
                        {/* Last part = current page → darker */}
                        <span className={i === segments.length - 1 ? "font-medium text-ink" : ""}>{format(seg)}</span>
                    </span>
                ))}
            </nav>

            {/* Right side — ms-auto pushes it to the end */}
            <div className="ms-auto flex items-center gap-4">
                {/* Notifications with count badge (real data later) */}
                <button type="button" aria-label="Notifications" className="relative rounded-control p-2 text-ink-2 hover:bg-primary-50">
                    <Bell className="size-5" />
                    <span className="absolute -end-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-danger text-[10px] font-bold text-white">
                        5
                    </span>
                </button>

                {/* Logged-in user: avatar, name, company, logout */}
                {userMenu}
            </div>
        </header>
    );
}