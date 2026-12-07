"use client";
// Left sidebar: logo, grouped menu with sub-menus, active state, full/mini (collapsed) modes.

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavSection } from "@/types/common";

type SidebarProps = {
    sections: NavSection[];     // menu to draw (already filtered)
    collapsed: boolean;         // true = icons only
    footer?: React.ReactNode;   // optional bottom box (company info)
};

export default function Sidebar({ sections, collapsed, footer }: SidebarProps) {
    // Current URL, e.g. "/locations/units"
    const pathname = usePathname();

    // Active if the URL matches the link or is a sub-page of it
    const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

    // Sub-menu link: active only if no sibling matches the URL more closely
    // (on /assets/categories → "Categories", not also "Asset Register" at /assets)
    const isActiveChild = (href: string, siblings: { href: string }[]) =>
        isActive(href) && !siblings.some((s) => s.href.length > href.length && isActive(s.href));

    // Which sub-menu is open — starts with the one that contains the current page
    const [openMenu, setOpenMenu] = useState<string | null>(
        sections.flatMap((s) => s.items).find((i) => i.children && isActive(i.href))?.href ?? null
    );

    return (
        // Fixed sidebar; "start-0" / "border-e" flip automatically for Arabic (RTL)
        <aside
            className={cn(
                "fixed inset-y-0 start-0 z-30 flex flex-col border-e border-border bg-surface transition-[width] duration-200",
                collapsed ? "w-sidebar-mini" : "w-sidebar"
            )}
        >
            {/* Company logo (Intelligent Project) — full logo in full mode, icon mark only in mini mode */}
            <div className={cn("flex h-topbar shrink-0 items-center border-b border-border", collapsed ? "justify-center" : "px-5")}>
                {collapsed ? (
                    <Image src="/images/logo-mark.png" alt="Intelligent Project" width={36} height={36} priority />
                ) : (
                    <Image src="/images/logo.png" alt="Intelligent Project" width={130} height={50} priority className="h-auto w-[130px]" />
                )}
            </div>

            {/* Menu — scrolls if it's taller than the screen */}
            <nav className="flex-1 overflow-y-auto px-3 py-4">
                {sections.map((section, i) => (
                    <div key={i} className="mb-4">
                        {/* Section title (e.g. "CORE") — full mode only */}
                        {section.title && !collapsed && (
                            <p className="mb-2 px-3 text-overline font-semibold uppercase tracking-wider text-ink-3">
                                {section.title}
                            </p>
                        )}

                        <ul className="space-y-1">
                            {section.items.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);

                                // Shared classes for every menu row
                                const row = cn(
                                    "flex w-full items-center gap-3 rounded-control px-3 py-2.5 font-medium transition-colors",
                                    collapsed && "justify-center"
                                );

                                // Case 1: "Soon" item — disabled, not clickable
                                if (item.soon) {
                                    return (
                                        <li key={item.href} title={item.label} className={cn(row, "cursor-not-allowed text-ink-3")}>
                                            <Icon className="size-5 shrink-0" />
                                            {!collapsed && (
                                                <>
                                                    <span className="flex-1">{item.label}</span>
                                                    <span className="rounded-full bg-warning-line px-2 py-0.5 text-caption text-warning-ink">Soon</span>
                                                </>
                                            )}
                                        </li>
                                    );
                                }

                                // Case 2: item with a sub-menu — button toggles it open/closed
                                if (item.children) {
                                    const open = openMenu === item.href;
                                    return (
                                        <li key={item.href}>
                                            <button
                                                type="button"
                                                title={collapsed ? item.label : undefined}
                                                onClick={() => setOpenMenu(open ? null : item.href)}
                                                className={cn(
                                                    row,
                                                    // Parent of the active page = light blue; the active child gets solid blue
                                                    active ? "bg-primary-50 text-primary-700" : "text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                                                )}
                                            >
                                                <Icon className="size-5 shrink-0" />
                                                {!collapsed && (
                                                    <>
                                                        <span className="flex-1 text-start">{item.label}</span>
                                                        {/* Arrow rotates when open */}
                                                        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
                                                    </>
                                                )}
                                            </button>

                                            {/* Sub-menu links — hidden in mini mode */}
                                            {open && !collapsed && (
                                                <ul className="ms-6 mt-1 space-y-1 border-s border-border ps-3">
                                                    {item.children.map((child) => (
                                                        <li key={child.href}>
                                                            <Link
                                                                href={child.href}
                                                                className={cn(
                                                                    "block rounded-control px-3 py-2 text-small",
                                                                    isActiveChild(child.href, item.children ?? [])
                                                                        ? "bg-primary-600 font-semibold text-white"
                                                                        : "text-ink-2 hover:text-primary-700"
                                                                )}
                                                            >
                                                                {child.label}
                                                            </Link>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </li>
                                    );
                                }

                                // Case 3: normal link
                                return (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            title={collapsed ? item.label : undefined}
                                            className={cn(
                                                row,
                                                active ? "bg-primary-600 text-white" : "text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                                            )}
                                        >
                                            <Icon className="size-5 shrink-0" />
                                            {!collapsed && <span>{item.label}</span>}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            {/* Bottom box (company info) — hidden in mini mode */}
            {!collapsed && footer}
        </aside>
    );
}