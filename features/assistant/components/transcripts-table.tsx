"use client";
/**
 * File: features/assistant/components/transcripts-table.tsx
 * Purpose: Conversations with the assistant for the office (Step 44, assistant-transcripts.view): who, when, how many messages, passed to the
 *          office. The text is only on the detail page, and opening it is written to the audit log.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShieldAlert } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { cn } from "@/lib/utils";
import type { TranscriptRow } from "../types";

const col = columnHelper<TranscriptRow>();
const COLUMNS = col.columns([
    col.accessor("residentName", {
        header: ({ column }) => <ColumnHeader column={column} title="Resident" />,
        cell: ({ row: { original: c } }) => (
            <div>
                {/* No prefetch: opening a conversation writes an audit row */}
                <Link prefetch={false} href={`/assistant/conversations/${c.id}`} className="font-semibold text-ink hover:text-primary-600 hover:underline">
                    {c.residentName}
                </Link>
                <p className="text-caption text-ink-3">{c.buildingName ?? "—"}</p>
            </div>
        ),
    }),
    col.accessor("lastMessageAt", { header: ({ column }) => <ColumnHeader column={column} title="Last message" />, cell: ({ getValue }) => <span className="text-small text-ink-2"><FormattedDate value={getValue()} time /></span>, meta: { className: "w-44" } }),
    col.accessor("messages", { header: ({ column }) => <ColumnHeader column={column} title="Messages" />, cell: ({ getValue }) => getValue(), meta: { className: "w-28" } }),
    col.accessor("channel", { header: ({ column }) => <ColumnHeader column={column} title="Where" />, cell: ({ getValue }) => <Badge tone={getValue() === "WHATSAPP" ? "success" : "primary"}>{getValue() === "WHATSAPP" ? "WhatsApp" : "App"}</Badge>, meta: { className: "w-28" } }),
    col.accessor("workRequestCode", {
        header: ({ column }) => <ColumnHeader column={column} title="Passed to the office" />,
        cell: ({ row: { original: c } }) =>
            c.workRequestId ? (
                <Link href={`/work-requests/${c.workRequestId}`} className="text-small font-medium text-primary-600 hover:underline">
                    {c.workRequestCode}
                </Link>
            ) : (
                <span className="text-small text-ink-3">—</span>
            ),
        meta: { className: "w-44" },
    }),
]);

export default function TranscriptsTable({ data }: { data: TranscriptRow[] }) {
    const [search, setSearch] = useState("");
    const rows = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((c) => !text || [c.residentName, c.buildingName ?? "", c.workRequestCode ?? ""].some((v) => v.toLowerCase().includes(text)));
    }, [data, search]);
    return (
        <>
            <p className="mb-4 flex items-center gap-2 rounded-control border border-warning-line bg-warning-soft p-3 text-small text-warning-ink">
                <ShieldAlert className="size-4 shrink-0" /> Personal data: open a conversation only when you need it. Every opening is in the audit log.
            </p>
            <div className="relative mb-4 w-fit">
                <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                <input aria-label="Search conversations" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search resident, building" className={cn(inputClass, "h-9 w-64 ps-9")} />
            </div>
            <DataTable columns={COLUMNS} data={rows} getRowId={(c) => c.id} emptyState={<p className="text-small">Nobody talked to the assistant yet.</p>} />
        </>
    );
}
