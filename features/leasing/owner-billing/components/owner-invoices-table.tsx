"use client";
/**
 * File: features/leasing/owner-billing/components/owner-invoices-table.tsx
 * Purpose: Owner invoices list of /owner-invoices (Step 40): code, owner + building, period, rent collected, total, still to
 *          pay, status. Search, owner and status filters narrow the rows the API sent for the chosen view.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ReceiptText, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { INVOICE_STATUSES } from "../invoice-status";
import { INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE } from "../tones";
import type { OwnerInvoice } from "../types";

const col = columnHelper<OwnerInvoice>();

const columns = col.columns([
    col.accessor("code", {
        header: ({ column }) => <ColumnHeader column={column} title="Invoice" />,
        cell: ({ row: { original: i } }) => (
            <Link href={`/owner-invoices/${i.id}`} className="font-mono text-small font-semibold text-primary-600 hover:underline">
                {i.code}
            </Link>
        ),
    }),
    col.accessor("ownerName", {
        header: ({ column }) => <ColumnHeader column={column} title="Owner" />,
        cell: ({ row: { original: i } }) => (
            <div className="text-small">
                <p className="font-medium text-ink">{i.ownerName}</p>
                <p className="text-caption text-ink-3">
                    {i.buildingName} · {i.agreementCode}
                </p>
            </div>
        ),
    }),
    col.accessor("periodStart", {
        header: ({ column }) => <ColumnHeader column={column} title="Period" />,
        cell: ({ row: { original: i } }) => (
            <span className="text-small whitespace-nowrap text-ink-2">
                <FormattedDate value={i.periodStart} /> → <FormattedDate value={i.periodEnd} />
            </span>
        ),
    }),
    col.accessor("rentCollected", { header: ({ column }) => <ColumnHeader column={column} title="Rent collected" />, cell: ({ row }) => <span className="text-small text-ink-2">{formatMoney(row.original.rentCollected)}</span> }),
    col.accessor("total", { header: ({ column }) => <ColumnHeader column={column} title="Total" />, cell: ({ row }) => <span className="text-small font-semibold text-ink">{formatMoney(row.original.total)}</span> }),
    col.accessor("balance", { header: ({ column }) => <ColumnHeader column={column} title="To pay" />, cell: ({ row }) => <span className="text-small text-ink-2">{row.original.balance > 0 ? formatMoney(row.original.balance) : "—"}</span> }),
    col.display({
        id: "status",
        header: () => <span>Status</span>,
        cell: ({ row: { original: i } }) => (
            <Badge tone={INVOICE_STATUS_TONE[i.status]} dot>
                {INVOICE_STATUS_LABEL[i.status]}
            </Badge>
        ),
    }),
]);

export default function OwnerInvoicesTable({ data }: { data: OwnerInvoice[] }) {
    const [search, setSearch] = useState("");
    const [owner, setOwner] = useState("");
    const [status, setStatus] = useState("");

    const owners = useMemo(() => [...new Map(data.map((i) => [i.ownerId, i.ownerName])).entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)), [data]);
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((i) => (!owner || i.ownerId === owner) && (!status || i.status === status) && (!text || [i.code, i.ownerName, i.buildingName, i.agreementCode].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, owner, status]);
    // Whole dirhams, so the sum never drifts
    const open = filtered.reduce((sum, i) => sum + (i.status === "DRAFT" ? 0 : Math.round(i.balance * 100)), 0) / 100;

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search invoices" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search code, owner, building" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Owners" value={owner} options={owners} onChange={setOwner} />
                <FilterSelect label="Statuses" value={status} options={INVOICE_STATUSES.map((value) => ({ value, label: INVOICE_STATUS_LABEL[value] }))} onChange={setStatus} />
                <p className="ms-auto text-small font-medium text-ink-2">
                    {filtered.length} invoice(s) · {formatMoney(open)} unpaid
                </p>
            </div>
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(i) => i.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <ReceiptText className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No invoices here</p>
                        <p className="text-small">“Generate invoices” drafts one per management agreement.</p>
                    </div>
                }
            />
        </>
    );
}
