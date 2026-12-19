"use client";
/**
 * File: features/whatsapp/components/log-table.tsx
 * Purpose: The last 300 WhatsApp messages with their delivery state and errors (Step 44) — never their text.
 */
import Badge, { type BadgeTone } from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FormattedDate from "@/components/ui/formatted-date";
import type { LogRow, MessageStatus } from "../types";

export const STATUS_LABEL: Record<MessageStatus, string> = { RECEIVED: "Waiting", PROCESSED: "Read", QUEUED: "Waiting", SENT: "Sent", DELIVERED: "Delivered", READ: "Read", FAILED: "Failed" };
const TONE: Record<MessageStatus, BadgeTone> = { RECEIVED: "warning", PROCESSED: "success", QUEUED: "warning", SENT: "primary", DELIVERED: "success", READ: "success", FAILED: "danger" };

const col = columnHelper<LogRow>();
const COLUMNS = col.columns([
    col.accessor("createdAt", { header: ({ column }) => <ColumnHeader column={column} title="When" />, cell: ({ getValue }) => <span className="text-small text-ink-2"><FormattedDate value={getValue()} time /></span>, meta: { className: "w-44" } }),
    col.accessor("name", { header: ({ column }) => <ColumnHeader column={column} title="Contact" />, cell: ({ getValue }) => <span dir="auto" className="font-medium text-ink">{getValue()}</span> }),
    col.accessor("direction", { header: ({ column }) => <ColumnHeader column={column} title="Message" />, cell: ({ row: { original: m } }) => <span className="text-small text-ink-2">{m.direction === "IN" ? "From them" : m.sentByName ? `From ${m.sentByName}` : "Automatic"} · {m.kind}</span> }),
    col.accessor("status", {
        header: ({ column }) => <ColumnHeader column={column} title="State" />,
        cell: ({ row: { original: m } }) => (
            <div>
                <Badge tone={TONE[m.status]}>{STATUS_LABEL[m.status]}</Badge>
                {m.error && <p className="mt-1 text-caption text-danger-ink">{m.error}</p>}
            </div>
        ),
    }),
    col.accessor("workRequestCode", { header: ({ column }) => <ColumnHeader column={column} title="Request" />, cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue() ?? "—"}</span>, meta: { className: "w-32" } }),
]);

export default function LogTable({ data }: { data: LogRow[] }) {
    return <DataTable columns={COLUMNS} data={data} getRowId={(m) => m.id} emptyState={<p className="text-small">No messages yet.</p>} />;
}
