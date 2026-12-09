"use client";
/**
 * File: components/layout/platform-shell.tsx
 * Purpose: iProtek Super Admin portal frame — dark indigo sidebar (PLATFORM_NAV), the shared topbar
 *          (🏠 = /platform) and the page content. Collapsible like the company portal.
 *          The menu and the topbar read the URL (usePathname) → each inside <Suspense> (Cache Components).
 */
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { ShieldCheck } from "lucide-react";
import Topbar from "./topbar";
import { PLATFORM_NAV } from "@/config/navigation";
import { cn } from "@/lib/utils";

type PlatformShellProps = {
    children: React.ReactNode;
    userMenu?: React.ReactNode; // server component from the layout (name, role, logout)
};

export default function PlatformShell({ children, userMenu }: PlatformShellProps) {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <div className="min-h-screen">
            {/* ---------- Dark sidebar ---------- */}
            <aside
                className={cn(
                    "fixed inset-y-0 start-0 z-30 flex flex-col bg-platform text-white transition-[width] duration-200",
                    collapsed ? "w-sidebar-mini" : "w-sidebar"
                )}
            >
                {/* Logo + "Super Admin" */}
                <div className={cn("flex h-topbar shrink-0 items-center gap-3 border-b border-white/10", collapsed ? "justify-center" : "px-5")}>
                    <span className="grid size-9 place-items-center rounded-control bg-white">
                        <Image src="/images/logo-mark.png" alt="iProtek" width={28} height={28} priority />
                    </span>
                    {!collapsed && (
                        <div className="leading-tight">
                            <p className="font-semibold">iProtek</p>
                            <p className="text-caption text-white/60">Super Admin</p>
                        </div>
                    )}
                </div>

                {/* Menu (reads the URL → inside Suspense) */}
                <Suspense fallback={<nav className="flex-1" />}>
                    <PlatformNav collapsed={collapsed} />
                </Suspense>

                {/* Bottom note */}
                {!collapsed && (
                    <div className="m-3 flex items-center gap-2 rounded-control bg-platform-2 p-3 text-caption text-white/70">
                        <ShieldCheck className="size-4 shrink-0" />
                        Every company visit is logged.
                    </div>
                )}
            </aside>

            {/* ---------- Topbar + page ---------- */}
            <div className={cn("transition-[padding] duration-200", collapsed ? "ps-sidebar-mini" : "ps-sidebar")}>
                <Suspense fallback={<header className="sticky top-0 z-20 h-topbar border-b border-border bg-surface" />}>
                    <Topbar homeHref="/platform" userMenu={userMenu} onToggle={() => setCollapsed((c) => !c)} />
                </Suspense>
                <main className="p-6">{children}</main>
            </div>
        </div>
    );
}

// Menu links; Overview is active only on /platform itself, Companies also on its sub-pages
function PlatformNav({ collapsed }: { collapsed: boolean }) {
    const pathname = usePathname();
    const isActive = (href: string, exact?: boolean) => pathname === href || (!exact && pathname.startsWith(href + "/"));

    return (
            <nav className="flex-1 overflow-y-auto px-3 py-4">
                {!collapsed && <p className="mb-2 px-3 text-overline font-semibold uppercase tracking-wider text-white/50">Platform</p>}
                <ul className="space-y-1">
                    {PLATFORM_NAV.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.href, item.exact);
                        return (
                            <li key={item.href}>
                                <Link
                                    href={item.href}
                                    title={collapsed ? item.label : undefined}
                                    className={cn(
                                        "flex items-center gap-3 rounded-control px-3 py-2.5 font-medium transition-colors",
                                        collapsed && "justify-center",
                                        active ? "bg-platform-2 text-white" : "text-white/70 hover:bg-platform-2 hover:text-white"
                                    )}
                                >
                                    <Icon className="size-5 shrink-0" />
                                    {!collapsed && <span>{item.label}</span>}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
    );
}
