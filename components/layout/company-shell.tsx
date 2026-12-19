"use client";
/**
 * File: components/layout/company-shell.tsx
 * Purpose: Company portal frame — sidebar (filtered by the user's permissions and the company's modules),
 *          topbar and the page content. Also provides the company time zone to client components
 *          (TimeZoneProvider, read by <FormattedDate>). During a support visit (iProtek staff inside the
 *          company) a SupportBanner sits above everything.
 *          Print (e.g. a report → "Save as PDF"): sidebar, banner and topbar are hidden, only the page content prints.
 */
import { Suspense, use, useState } from "react";
import Sidebar from "./sidebar";
import SupportBanner from "./support-banner";
import Topbar from "./topbar";
import { COMPANY_NAV } from "@/config/navigation";
import type { CurrentUser } from "@/features/auth/types";
import { DEFAULT_TIME_ZONE } from "@/lib/format";
import { filterNav } from "@/lib/permissions";
import { TimeZoneProvider } from "@/lib/time-zone";
import { cn } from "@/lib/utils";

type CompanyShellProps = {
    children: React.ReactNode;
    userMenu?: React.ReactNode;
    bell?: React.ReactNode; // notifications (Step 44)
    userPromise: Promise<CurrentUser | undefined>; // from the layout (not awaited there)
};

export default function CompanyShell({ children, userMenu, bell, userPromise }: CompanyShellProps) {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <div className="min-h-screen">
            {/* Empty sidebar of the same width while the user loads (not printed) */}
            <div className="print:hidden">
                <Suspense fallback={<aside className={cn("fixed inset-y-0 start-0 z-30 border-e border-border bg-surface", collapsed ? "w-sidebar-mini" : "w-sidebar")} />}>
                    <PermittedSidebar userPromise={userPromise} collapsed={collapsed} />
                </Suspense>
            </div>
            <div className={cn("transition-[padding] duration-200 print:ps-0", collapsed ? "ps-sidebar-mini" : "ps-sidebar")}>
                {/* iProtek support visit → banner with Exit; topbar (neither is printed) */}
                <div className="print:hidden">
                    <Suspense fallback={null}>
                        <VisitBanner userPromise={userPromise} />
                    </Suspense>
                    <Suspense fallback={<header className="sticky top-0 z-20 h-topbar border-b border-border bg-surface" />}>
                        <Topbar userMenu={userMenu} bell={bell} onToggle={() => setCollapsed((c) => !c)} />
                    </Suspense>
                </div>
                <main className="p-6 print:p-0">
                    <TimeZoneProvider userPromise={userPromise}>{children}</TimeZoneProvider>
                </main>
            </div>
        </div>
    );
}

// Waits for the user (use() + Suspense), then shows only the pages their role and the company's modules allow
function PermittedSidebar({ userPromise, collapsed }: { userPromise: Promise<CurrentUser | undefined>; collapsed: boolean }) {
    const user = use(userPromise);
    const nav = filterNav(COMPANY_NAV, user);

    return (
        <Sidebar
            sections={nav}
            collapsed={collapsed}
            footer={<div className="m-3 rounded-control border p-3"><p>{user?.company?.name ?? "iProtek Platform"}</p></div>}
        />
    );
}

// The support banner, only during a support visit
function VisitBanner({ userPromise }: { userPromise: Promise<CurrentUser | undefined> }) {
    const user = use(userPromise);
    if (!user?.support || !user.company) return null;
    return <SupportBanner companyName={user.company.name} timeZone={user.company.timeZone ?? DEFAULT_TIME_ZONE} visit={user.support} />;
}
