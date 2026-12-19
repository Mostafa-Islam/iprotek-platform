"use client";
/**
 * File: features/whatsapp/components/inbox-table.tsx
 * Purpose: WhatsApp inbox of the office (Step 44): who wrote, who waits for an answer, the last request made. Texts are only on the
 *          conversation page (opening it is written to the audit log).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { MessageCircle, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { cn } from "@/lib/utils";
import type { ContactRow } from "../types";

const col = columnHelper<ContactRow>();
const COLUMNS = col.columns([
    col.accessor((c) => c.name ?? c.profileName ?? c.phone, {
        id: "name",
        header: ({ column }) => <ColumnHeader column={column} title="Contact" />,
        cell: ({ row: { original: c } }) => (
            <div>
                {/* No prefetch: opening a conversation writes an audit row */}
                <Link prefetch={false} href={`/whatsapp/${c.id}`} className="font-semibold text-ink hover:text-primary-600 hover:underline">
                    {c.name ?? c.profileName ?? "Unknown"}
                </Link>
                <p className="text-caption text-ink-3">
                    <span dir="ltr">{c.phone}</span>
                    {c.place && ` · ${c.place}`}
                </p>
            </div>
        ),
    }),
    col.accessor("kind", { header: ({ column }) => <ColumnHeader column={column} title="Who" />, cell: ({ getValue }) => <Badge tone={getValue() === "unknown" ? "warning" : getValue() === "staff" ? "indigo" : "primary"}>{{ resident: "Resident", staff: "Staff", unknown: "Unknown number" }[getValue()]}</Badge>, meta: { className: "w-40" } }),
    col.accessor((c) => c.lastInboundAt ?? "", { id: "last", header: ({ column }) => <ColumnHeader column={column} title="Last message" />, cell: ({ row: { original: c } }) => <span className="text-small text-ink-2">{c.lastInboundAt ? <FormattedDate value={c.lastInboundAt} time /> : "—"}</span>, meta: { className: "w-44" } }),
    col.accessor((c) => c.lastRequest?.workRequestCode ?? "", {
        id: "request",
        header: ({ column }) => <ColumnHeader column={column} title="Last request" />,
        cell: ({ row: { original: c } }) =>
            c.lastRequest ? (
                <Link href={`/work-requests/${c.lastRequest.workRequestId}`} className="text-small font-medium text-primary-600 hover:underline">
                    {c.lastRequest.workRequestCode}
                </Link>
            ) : (
                <span className="text-small text-ink-3">—</span>
            ),
        meta: { className: "w-36" },
    }),
    col.accessor("needsReply", { header: ({ column }) => <ColumnHeader column={column} title="Waiting" />, cell: ({ getValue }) => (getValue() ? <Badge tone="danger" dot>Needs an answer</Badge> : null), meta: { className: "w-40" } }),
]);

export default function InboxTable({ data }: { data: ContactRow[] }) {
    const [search, setSearch] = useState("");
    const [view, setView] = useState("");
    const rows = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((c) => (!view || (view === "waiting" ? c.needsReply : c.kind === "unknown")) && (!text || [c.name ?? "", c.profileName ?? "", c.phone, c.place ?? ""].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, view]);
    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search contacts" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone, unit" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Contacts" value={view} options={[{ value: "waiting", label: "Needs an answer" }, { value: "unknown", label: "Unknown numbers" }]} onChange={setView} />
            </div>
            <DataTable
                columns={COLUMNS}
                data={rows}
                getRowId={(c) => c.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <MessageCircle className="size-8 text-ink-3" />
                        <p className="text-small">Nobody wrote yet.</p>
                    </div>
                }
            />
        </>
    );
}
