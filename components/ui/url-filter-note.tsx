/**
 * File: components/ui/url-filter-note.tsx
 * Purpose: Small bar above a list opened from a link with filters (e.g. from the dashboard): "Showing: Overdue ·
 *          Open" + "Show all" (the same page without the filters). Nothing when no URL filter is on.
 *          Works in server components (a plain link).
 */
import Link from "next/link";
import { Filter, X } from "lucide-react";
import { Tx } from "@/i18n/tx";

type UrlFilterNoteProps = { labels: string[]; clearHref: string };

export default function UrlFilterNote({ labels, clearHref }: UrlFilterNoteProps) {
    if (labels.length === 0) return null;
    return (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-control border border-primary-100 bg-primary-50 px-4 py-2 text-small text-primary-700">
            <Filter className="size-4" />
            <span>
                <Tx>Showing:</Tx> <b>{labels.join(" · ")}</b>
            </span>
            <Link href={clearHref} className="ms-auto inline-flex items-center gap-1 font-medium hover:underline">
                <X className="size-3.5" />
                <Tx>Show all</Tx>
            </Link>
        </div>
    );
}
