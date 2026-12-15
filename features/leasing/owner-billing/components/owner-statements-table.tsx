"use client";
/**
 * File: features/leasing/owner-billing/components/owner-statements-table.tsx
 * Purpose: Owner statements of /owner-statements (Step 40), one row per agreement and period: rent collected, what is taken
 *          off, net to the owner, and whether it was paid. Owner and month filters narrow the rows the API sent; the totals
 *          follow them.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import type { OwnerStatementRow } from "../types";

const col = columnHelper<OwnerStatementRow>();
const money = (v: number) => <span className="text-small text-ink-2">{formatMoney(v)}</span>;

const columns = col.columns([
    col.accessor("ownerName", {
        header: ({ column }) => <ColumnHeader column={column} title="Owner" />,
        cell: ({ row: { original: s } }) => (
            <div className="text-small">
                <Link href={`/owner-statements/${s.id}`} className="font-medium text-primary-600 hover:underline">
                    {s.ownerName}
                </Link>
                <p className="text-caption text-ink-3">
                    {s.buildingName} · {s.agreementCode}
                </p>
            </div>
        ),
    }),
    col.accessor("periodStart", {
        header: ({ column }) => <ColumnHeader column={column} title="Period" />,
        cell: ({ row: { original: s } }) => (
            <span className="text-small whitespace-nowrap text-ink-2">
                <FormattedDate value={s.periodStart} /> → <FormattedDate value={s.periodEnd} />
            </span>
        ),
    }),
    col.display({ id: "collected", header: () => <span>Rent collected</span>, cell: ({ row }) => money(row.original.statement.collected) }),
    col.display({ id: "off", header: () => <span>Taken off</span>, cell: ({ row }) => money(row.original.statement.toDeduct) }),
    col.display({ id: "net", header: () => <span>Net to owner</span>, cell: ({ row }) => <span className="text-small font-semibold text-ink">{formatMoney(row.original.statement.net)}</span> }),
    col.display({
        id: "state",
        header: () => <span>Paid to owner</span>,
        cell: ({ row: { original: s } }) =>
            s.remittance ? (
                <Badge tone="success">
                    {formatMoney(s.remittance.amount)} · <FormattedDate value={s.remittance.paidOn} />
                </Badge>
            ) : s.status === "DRAFT" ? (
                <Badge tone="neutral">Draft invoice</Badge>
            ) : s.statement.collected > 0 ? (
                <Badge tone="warning">To pay</Badge>
            ) : (
                <Badge tone="neutral">Nothing to pay</Badge>
            ),
    }),
]);

export default function OwnerStatementsTable({ data, ownerId }: { data: OwnerStatementRow[]; ownerId?: string }) {
    const owners = useMemo(() => [...new Map(data.map((s) => [s.ownerId, s.ownerName])).entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)), [data]);
    const months = useMemo(() => [...new Set(data.map((s) => s.periodEnd.slice(0, 7)))].sort().reverse().map((m) => ({ value: m, label: m })), [data]);
    const [owner, setOwner] = useState(ownerId ?? "");
    const [month, setMonth] = useState("");
    const filtered = useMemo(() => data.filter((s) => (!owner || s.ownerId === owner) && (!month || s.periodEnd.startsWith(month))), [data, owner, month]);
    // Still to pay to the owners (whole dirhams)
    const toPay = filtered.reduce((sum, s) => sum + (s.remittance || s.status === "DRAFT" ? 0 : Math.round(s.statement.net * 100)), 0) / 100;

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <FilterSelect label="Owners" value={owner} options={owners} onChange={setOwner} />
                <FilterSelect label="Periods" value={month} options={months} onChange={setMonth} />
                <p className="ms-auto text-small font-medium text-ink-2">
                    {filtered.length} statement(s) · {formatMoney(toPay)} to pay to owners
                </p>
            </div>
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(s) => s.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <FileSpreadsheet className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No statements here</p>
                        <p className="text-small">A statement comes with the owner invoice of the period.</p>
                    </div>
                }
            />
        </>
    );
}
