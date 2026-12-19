"use client";
/**
 * File: features/resident-app/components/resident-shell.tsx
 * Purpose: The frame of the resident app (Step 44): company name and bell on top, the page, the tabs at the bottom (phone) or on top (wide
 *          screen), the chat button. Mobile first; the company's colour; language and direction. The same pages as before, no office menu.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot } from "lucide-react";
import type { CurrentUser } from "@/features/auth/types";
import { dirOf } from "@/i18n";
import { LocaleProvider, useT } from "@/i18n/provider";
import { can, hasModule } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { DEFAULT_COLOR, isReadable, shades } from "../app-look";
import { activeTab, tabsFor } from "../nav";
import { AppEffects, InstallPrompt, OfflineBar } from "./app-effects";
import { ICONS } from "./link-list";

// The manifest, icon and colour of the installed app. React moves these tags into <head>
function AppHead({ app, name }: { app: NonNullable<NonNullable<CurrentUser["company"]>["app"]>; name: string }) {
    return (
        <>
            <link rel="manifest" href={`/api/app/${app.key}/manifest`} />
            <link rel="apple-touch-icon" href={app.hasIcon ? `/api/app/${app.key}/icon` : "/images/app-192.png"} />
            <meta name="theme-color" content={app.color && isReadable(app.color) ? app.color : DEFAULT_COLOR} />
            <meta name="apple-mobile-web-app-title" content={name} />
            <meta name="mobile-web-app-capable" content="yes" />
        </>
    );
}

export default function ResidentShell({ user, bell, children }: { user: CurrentUser; bell: React.ReactNode; children: React.ReactNode }) {
    const locale = user.locale ?? "en";
    const app = user.company?.app;
    // pb-40: the end of a page stays free of the tabs and the chat button
    return (
        <LocaleProvider locale={locale}>
            {app && <AppHead app={app} name={user.company!.name} />}
            <AppEffects userId={user.id} locale={locale} />
            <div lang={locale} dir={dirOf(locale)} style={shades(app?.color)} className={cn("min-h-dvh bg-bg pb-40 lg:pb-8 print:pb-0", locale === "ar" && "font-arabic")}>
                <Header user={user} bell={bell} />
                <OfflineBar />
                <main className="mx-auto w-full max-w-5xl p-4 sm:p-6 print:p-0">
                    <InstallPrompt />
                    {children}
                </main>
                <ChatButton user={user} />
                <Tabs user={user} place="bottom" />
            </div>
        </LocaleProvider>
    );
}

function Header({ user, bell }: { user: CurrentUser; bell: React.ReactNode }) {
    return (
        <header className="sticky top-0 z-30 border-b border-border bg-surface/95 pt-[env(safe-area-inset-top)] backdrop-blur print:hidden">
            <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
                <Link href="/dashboard" className="min-w-0 truncate font-semibold text-primary-700">
                    {user.company?.name}
                </Link>
                <Tabs user={user} place="top" />
                <span className="ms-auto">{bell}</span>
            </div>
        </header>
    );
}

function Tabs({ user, place }: { user: CurrentUser; place: "top" | "bottom" }) {
    const t = useT();
    const active = activeTab(usePathname());
    const tabs = tabsFor({ modules: user.company?.modules ?? [], permissions: user.role?.permissions ?? [] });
    const bottom = place === "bottom";
    return (
        <nav aria-label={t("nav.menu")} className={bottom ? "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden" : "ms-6 hidden lg:block"}>
            <ul className={bottom ? "mx-auto flex max-w-lg" : "flex gap-1"}>
                {tabs.map((tab) => {
                    const Icon = ICONS[tab.icon];
                    const on = tab.href === active;
                    return (
                        <li key={tab.href} className={bottom ? "flex-1" : undefined}>
                            <Link href={tab.href} aria-current={on ? "page" : undefined} className={cn("flex items-center justify-center font-medium", bottom ? "min-h-14 flex-col gap-0.5 px-1 py-2 text-[11px]" : "gap-2 rounded-control px-3 py-2 text-small", on ? "text-primary-600" : "text-ink-3 hover:text-ink")}>
                                <Icon className={bottom ? "size-5" : "size-4"} aria-hidden /> <span className="truncate">{t(tab.label)}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

// "Ask" on every page except the chat itself
function ChatButton({ user }: { user: CurrentUser }) {
    const t = useT();
    const pathname = usePathname();
    if (pathname === "/ask" || !hasModule(user, "assistant") || !can(user, "my-assistant.view")) return null;
    return (
        <Link href="/ask" aria-label={t("chat.title")} className="fixed end-4 bottom-20 z-20 grid size-14 place-items-center rounded-full bg-primary-600 text-white shadow-pop hover:bg-primary-700 lg:bottom-6 print:hidden">
            <Bot className="size-6" />
        </Link>
    );
}
