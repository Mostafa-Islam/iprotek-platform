/**
 * File: features/leasing/rent/components/view-links.tsx
 * Purpose: The quick views of /rent, /cheques and /deposits as links (Step 39) — the API filters the rows, so a view shows
 *          the same number as the dashboard. Server component.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";

export type ViewLink = { href: string; label: string; active: boolean; warn?: boolean };

export default function ViewLinks({ label, links }: { label: string; links: ViewLink[] }) {
    return (
        <nav aria-label={label} className="mb-4 flex flex-wrap gap-2">
            {links.map((l) => (
                <Link
                    key={l.href}
                    href={l.href}
                    aria-current={l.active ? "page" : undefined}
                    className={cn(
                        "inline-flex h-9 items-center rounded-full border px-4 text-small font-medium",
                        l.active ? "border-primary-600 bg-primary-600 text-white" : l.warn ? "border-danger-line bg-surface text-danger-ink hover:bg-danger-soft" : "border-border bg-surface text-ink-2 hover:bg-bg"
                    )}
                >
                    {l.label}
                </Link>
            ))}
        </nav>
    );
}
