"use client";
// Top header bar: collapse button, breadcrumb from the URL, company name, notifications, user menu.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronDown, ChevronRight, Home, PanelLeft } from "lucide-react";
import type { Session } from "@/lib/mock-session";

type TopbarProps = {
    session: Session;       // logged-in user + company
    onToggle: () => void;   // collapses/expands the sidebar
};

// Turns a URL part into a label: "audit-log" → "Audit Log"
const format = (s: string) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export default function Topbar({ session, onToggle }: TopbarProps) {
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
                <Link href="/dashboard" className="hover:text-primary-700">
                    <Home className="size-4" />
                </Link>
                {segments.map((seg, i) => (
                    <span key={seg} className="flex items-center gap-1.5">
                        {/* Arrow flips for Arabic */}
                        <ChevronRight className="size-3.5 rtl:rotate-180" />
                        {/* Last part = current page → darker */}
                        <span className={i === segments.length - 1 ? "font-medium text-ink" : ""}>{format(seg)}</span>
                    </span>
                ))}
            </nav>

            {/* Right side — ms-auto pushes it to the end */}
            <div className="ms-auto flex items-center gap-4">
                {/* Company name (no switcher in the company portal) */}
                <span className="text-small font-semibold text-primary-700">{session.company.name}</span>

                {/* Notifications with count badge */}
                <button type="button" aria-label="Notifications" className="relative rounded-control p-2 text-ink-2 hover:bg-primary-50">
                    <Bell className="size-5" />
                    <span className="absolute -end-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-danger text-[10px] font-bold text-white">
                        5
                    </span>
                </button>

                {/* User avatar, name and role (dropdown added later) */}
                <button type="button" className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-full bg-indigo text-small font-semibold text-white">
                        {session.user.initials}
                    </span>
                    <span className="text-start leading-tight">
                        <span className="block text-small font-semibold">{session.user.name}</span>
                        <span className="block text-caption text-ink-3">
                            {session.user.title} · {session.user.role}
                        </span>
                    </span>
                    <ChevronDown className="size-4 text-ink-3" />
                </button>
            </div>
        </header>
    );
}