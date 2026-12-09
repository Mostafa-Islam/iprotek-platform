/**
 * File: components/ui/data-table/server-pagination.tsx
 * Purpose: Footer for tables paged by the API (e.g. the audit log): "Showing 26 to 50 of 312 entries" and
 *          ‹ Previous / Next › links. The page is a URL parameter, so the browser's Back button and shared
 *          links keep the page. Works in server components (plain links, no client JavaScript).
 */
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type ServerPaginationProps = {
    path: string; // page URL, e.g. "/audit-log"
    params: Record<string, string>; // current filters (kept on every link)
    page: number;
    pageSize: number;
    total: number;
};

export default function ServerPagination({ path, params, page, pageSize, total }: ServerPaginationProps) {
    const pageCount = Math.max(Math.ceil(total / pageSize), 1);
    const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, total);

    // Same filters, another page
    const hrefFor = (target: number) => `${path}?${new URLSearchParams({ ...params, page: String(target) }).toString()}`;

    // Link styled as a button; disabled = plain text
    const step = (target: number, label: string, icon: React.ReactNode, disabled: boolean) =>
        disabled ? (
            <span className="inline-flex h-8 items-center gap-1 rounded-control border border-border px-3 text-small text-ink-3 opacity-50">{icon}{label}</span>
        ) : (
            <Link href={hrefFor(target)} className={cn("inline-flex h-8 items-center gap-1 rounded-control border border-border bg-surface px-3 text-small text-ink-2 hover:bg-bg")}>
                {icon}
                {label}
            </Link>
        );

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-small text-ink-2">
            {/* ---------- Counts ---------- */}
            <span>
                Showing {from} to {to} of {total} entries
            </span>

            {/* ---------- Previous / page x of y / Next ---------- */}
            <div className="flex items-center gap-2">
                {step(page - 1, "Previous", <ChevronLeft className="size-4 rtl:rotate-180" />, page <= 1)}
                <span className="px-2">
                    Page {page} of {pageCount}
                </span>
                {step(page + 1, "Next", <ChevronRight className="size-4 rtl:rotate-180" />, page >= pageCount)}
            </div>
        </div>
    );
}
