"use client";
/**
 * File: features/dashboard/components/quick-actions.tsx
 * Purpose: Row of small secondary buttons under the hero (New work order, New request, Add asset, Reports), only the
 *          ones the user may use (quick-actions.ts). Renders nothing when there are none.
 */
import Link from "next/link";
import type { CurrentUser } from "@/features/auth/types";
import { visibleQuickActions } from "../quick-actions";
import { Tx, useTr } from "@/i18n/tx";

export default function QuickActions({ user }: { user: CurrentUser | undefined }) {
    const tr = useTr();
    const actions = visibleQuickActions(user);
    if (actions.length === 0) return null;
    return (
        <nav aria-label={tr("Quick actions")} className="flex flex-wrap gap-2">
            {actions.map(({ key, label, href, icon: Icon }) => (
                <Link
                    key={key}
                    href={href}
                    className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 shadow-card transition hover:bg-bg hover:text-ink"
                >
                    <Icon className="size-4 text-primary-600" aria-hidden />
                    <Tx>{label}</Tx>
                </Link>
            ))}
        </nav>
    );
}
