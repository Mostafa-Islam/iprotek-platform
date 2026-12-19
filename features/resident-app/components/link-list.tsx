/**
 * File: features/resident-app/components/link-list.tsx
 * Purpose: A list of pages of the resident app with icons (Step 44): the "Book" and "More" pages. ICONS maps nav.ts' icon names.
 */
import Link from "next/link";
import { Bot, CalendarCheck2, CalendarHeart, ChevronRight, CircleEllipsis, ConciergeBell, CreditCard, Dumbbell, FileCheck, House, Inbox, ListChecks, PartyPopper, Settings, Wrench, type LucideIcon } from "lucide-react";
import type { Translate } from "@/i18n";
import type { ResidentLink } from "../nav";

export const ICONS: Record<string, LucideIcon> = { home: House, wrench: Wrench, calendar: CalendarCheck2, card: CreditCard, inbox: Inbox, menu: CircleEllipsis, dumbbell: Dumbbell, bell: ConciergeBell, heart: CalendarHeart, list: ListChecks, party: PartyPopper, file: FileCheck, bot: Bot, settings: Settings };

export default function LinkList({ links, t, children }: { links: ResidentLink[]; t: Translate; children?: React.ReactNode }) {
    return (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
            {links.map((l) => {
                const Icon = ICONS[l.icon];
                return (
                    <li key={l.href}>
                        <Link href={l.href} className="flex items-center gap-4 px-5 py-4 hover:bg-bg">
                            <Icon className="size-5 shrink-0 text-primary-600" />
                            <span className="flex-1">
                                <span className="block font-medium text-ink">{t(l.label)}</span>
                                {l.text && <span className="block text-small text-ink-3">{t(l.text)}</span>}
                            </span>
                            <ChevronRight className="size-5 text-ink-3 rtl:rotate-180" />
                        </Link>
                    </li>
                );
            })}
            {children && <li>{children}</li>}
        </ul>
    );
}
