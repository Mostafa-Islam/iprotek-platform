/**
 * File: features/settings/components/settings-card.tsx
 * Purpose: One card on the Settings overview page — icon, title, description; the whole card is a link.
 */
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

type SettingsCardProps = { href: string; icon: LucideIcon; title: string; description: string };

export default function SettingsCard({ href, icon: Icon, title, description }: SettingsCardProps) {
    return (
        <Link href={href} className="group flex items-start gap-4 rounded-card border border-border bg-surface p-5 shadow-card transition-colors hover:border-primary-500">
            <span className="grid size-10 shrink-0 place-items-center rounded-control bg-primary-50 text-primary-600">
                <Icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{title}</span>
                <span className="mt-1 block text-small text-ink-3">{description}</span>
            </span>
            <ChevronRight className="mt-2 size-4 text-ink-3 group-hover:text-primary-600 rtl:rotate-180" />
        </Link>
    );
}
