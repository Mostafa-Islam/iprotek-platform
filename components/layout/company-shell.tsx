"use client";
/**
 * File: components/layout/company-shell.tsx
 * Purpose: Company portal frame — sidebar (filtered by the user's permissions),
 *          topbar and the page content. Also provides the company time zone to client components
 *          (TimeZoneProvider, read by <FormattedDate>).
 */
import { Suspense, use, useState } from "react";
import Sidebar from "./sidebar";
import Topbar from "./topbar";
import { COMPANY_NAV } from "@/config/navigation";
import type { CurrentUser } from "@/features/auth/types";
import { filterNav } from "@/lib/permissions";
import { mockSession } from "@/lib/mock-session";
import { TimeZoneProvider } from "@/lib/time-zone";
import { cn } from "@/lib/utils";

type CompanyShellProps = {
    children: React.ReactNode;
    userMenu?: React.ReactNode;
    userPromise: Promise<CurrentUser | undefined>; // from the layout (not awaited there)
};

export default function CompanyShell({ children, userMenu, userPromise }: CompanyShellProps) {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <div className="min-h-screen">
            {/* Empty sidebar of the same width while the user loads */}
            <Suspense fallback={<aside className={cn("fixed inset-y-0 start-0 z-30 border-e border-border bg-surface", collapsed ? "w-sidebar-mini" : "w-sidebar")} />}>
                <PermittedSidebar userPromise={userPromise} collapsed={collapsed} />
            </Suspense>
            <div className={cn("transition-[padding] duration-200", collapsed ? "ps-sidebar-mini" : "ps-sidebar")}>
                <Suspense fallback={<header className="sticky top-0 z-20 h-topbar border-b border-border bg-surface" />}>
                    <Topbar session={mockSession} userMenu={userMenu} onToggle={() => setCollapsed((c) => !c)} />
                </Suspense>
                <main className="p-6">
                    <TimeZoneProvider userPromise={userPromise}>{children}</TimeZoneProvider>
                </main>
            </div>
        </div>
    );
}

// Waits for the user (use() + Suspense), then shows only the pages their role allows
function PermittedSidebar({ userPromise, collapsed }: { userPromise: Promise<CurrentUser | undefined>; collapsed: boolean }) {
    const user = use(userPromise);

    // Real permissions; modules still come from the mock plan until the Super Admin portal exists
    const session = { ...mockSession, permissions: user?.role?.permissions ?? [] };
    const nav = filterNav(COMPANY_NAV, session);

    return (
        <Sidebar
            sections={nav}
            collapsed={collapsed}
            footer={<div className="m-3 rounded-control border p-3"><p>{user?.company?.name ?? session.company.name}</p></div>}
        />
    );
}