"use client";
/**
 * File: features/leasing/rent/components/rent-table.tsx
 * Purpose: Collections list of /rent (Step 39): the installments the API sent for the chosen view — tenant + unit, lease, due
 *          date with "N days late", amount, paid, still to pay. Search and building filters narrow the rows. A payment is
 *          recorded on the lease (Schedule tab).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { INSTALLMENT_STATUS_LABEL, INSTALLMENT_STATUS_TONE } from "../tones";
import type { RentRow } from "../types";

const col = columnHelper<RentRow>();

export default function RentTable({ data, canOpenLease }: { data: RentRow[]; canOpenLease: boolean }) {
    const [search, setSearch] = useState("");
    const [buildingId, setBuildingId] = useState("");

    const buildings = useMemo(() => [...new Map(data.map((r) => [r.buildingId, r.buildingName])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((r) => (!buildingId || r.buildingId === buildingId) && (!text || [r.contractCode, r.tenantName, r.unitNumber].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, buildingId]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("tenantName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Tenant" />,
                    cell: ({ row: { original: r } }) => (
                        <div className="text-small">
                            <p className="font-medium text-ink">{r.tenantName}</p>
                            <p className="text-caption text-ink-3">
                                {r.unitNumber} · {r.buildingName}
                            </p>
                        </div>
                    ),
                }),
                col.accessor("contractCode", {
                    header: ({ column }) => <ColumnHeader column={column} title="Lease" />,
                    cell: ({ row: { original: r } }) => (
                        <div className="text-small">
                            {canOpenLease ? (
                                <Link href={`/contracts/${r.contractId}?tab=schedule`} className="font-mono font-semibold text-primary-600 hover:underline">
                                    {r.contractCode}
                                </Link>
                            ) : (
                                <span className="font-mono text-ink">{r.contractCode}</span>
                            )}
                            <p className="text-caption text-ink-3">Installment {r.number}</p>
                        </div>
                    ),
                }),
                col.accessor("dueDate", {
                    header: ({ column }) => <ColumnHeader column={column} title="Due" />,
                    cell: ({ row: { original: r } }) => (
                        <div className="text-small text-ink-2">
                            <FormattedDate value={r.dueDate} />
                            {r.overdue && <p className="text-caption font-medium text-danger-ink">{r.daysLate} days late</p>}
                        </div>
                    ),
                }),
                col.accessor("amount", { header: ({ column }) => <ColumnHeader column={column} title="Amount" />, cell: ({ row }) => <span className="text-small text-ink-2">{formatMoney(row.original.amount)}</span> }),
                col.accessor("paid", { header: ({ column }) => <ColumnHeader column={column} title="Paid" />, cell: ({ row }) => <span className="text-small text-ink-2">{row.original.paid ? formatMoney(row.original.paid) : "—"}</span> }),
                col.accessor("balance", { header: ({ column }) => <ColumnHeader column={column} title="To pay" />, cell: ({ row }) => <span className="text-small font-semibold text-ink">{row.original.balance ? formatMoney(row.original.balance) : "—"}</span> }),
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row: { original: r } }) => <Badge tone={r.overdue ? "danger" : INSTALLMENT_STATUS_TONE[r.status]}>{r.overdue && r.status === "DUE" ? "Overdue" : INSTALLMENT_STATUS_LABEL[r.status]}</Badge>,
                }),
            ]),
        [canOpenLease]
    );

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search rent" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tenant, unit, lease" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Buildings" value={buildingId} options={buildings} onChange={setBuildingId} />
            </div>
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(r) => r.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <BadgeCheck className="size-8 text-success" />
                        <p className="font-medium text-ink">Nothing here</p>
                        <p className="text-small">No installment matches this view.</p>
                    </div>
                }
            />
        </>
    );
}
