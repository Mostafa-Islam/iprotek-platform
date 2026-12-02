"use client";
/**
 * File: components/layout/company-shell.tsx
 * Purpose: Company portal frame — sidebar + top bar + page content.
 * Holds the sidebar collapse state and filters the menu by permissions.
 * Sidebar and Topbar read the URL (usePathname), so they are wrapped in <Suspense>
 * — required by Next.js Cache Components. The fallbacks keep the same size so nothing jumps.
 */
import { Suspense, useState } from "react";
import Sidebar from "./sidebar";
import Topbar from "./topbar";
import { COMPANY_NAV } from "@/config/navigation";
import { filterNav } from "@/lib/permissions";
import { mockSession } from "@/lib/mock-session";
import { cn } from "@/lib/utils";

export default function CompanyShell({ children }: { children: React.ReactNode }) {
    // Collapse state lives here so both the sidebar and the top bar button can use it
    const [collapsed, setCollapsed] = useState(false);

    // Current session (fake for now) and the menu filtered by plan + permissions
    const session = mockSession;
    const nav = filterNav(COMPANY_NAV, session);

    return (
        <div className="min-h-screen">
            {/* Sidebar — empty placeholder of the same width while the URL is not known yet */}
            <Suspense
                fallback={
                    <aside className={cn("fixed inset-y-0 start-0 z-30 border-e border-border bg-surface", collapsed ? "w-sidebar-mini" : "w-sidebar")} />
                }
            >
                <Sidebar
                    sections={nav}
                    collapsed={collapsed}
                    // Company info box at the bottom of the sidebar
                    footer={
                        <div className="m-3 rounded-control border border-primary-100 bg-primary-50 p-3">
                            <p className="text-overline font-semibold uppercase text-ink-3">Company</p>
                            <p className="text-small font-semibold">{session.company.name}</p>
                            <p className="text-caption text-ink-3">
                                ID: {session.company.id} · {session.company.location}
                            </p>
                        </div>
                    }
                />
            </Suspense>

            {/* Content area — padding-start equals the sidebar width so nothing hides under it */}
            <div className={cn("transition-[padding] duration-200", collapsed ? "ps-sidebar-mini" : "ps-sidebar")}>
                {/* Top bar — empty bar of the same height as fallback */}
                <Suspense fallback={<header className="sticky top-0 z-20 h-topbar border-b border-border bg-surface" />}>
                    <Topbar session={session} onToggle={() => setCollapsed((c) => !c)} />
                </Suspense>

                {/* The current page renders here */}
                <main className="p-6">{children}</main>
            </div>
        </div>
    );
}