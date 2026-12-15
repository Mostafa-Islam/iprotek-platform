"use client";
/**
 * File: features/leasing/owner-billing/components/commissions-table.tsx
 * Purpose: Agents' commissions list of /commissions (Step 40): agent, lease, terms, amount, who pays it (+ the owner invoice it
 *          is billed on), status and the ⋯ steps. Search, payer and status filters narrow the rows the API sent.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Handshake, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { COMMISSION_STATUSES } from "../commission-status";
import { COMMISSION_STATUS_LABEL, COMMISSION_STATUS_TONE, PAYER_LABEL, PAYER_OPTIONS } from "../tones";
import type { Commission, OwnerBillingCan } from "../types";
import CommissionActions from "./commission-actions";

const col = columnHelper<Commission>();

type CommissionsTableProps = { data: Commission[]; today: string; can: OwnerBillingCan; canOpenLease: boolean };

export default function CommissionsTable({ data, today, can, canOpenLease }: CommissionsTableProps) {
    const [search, setSearch] = useState("");
    const [payer, setPayer] = useState("");
    const [status, setStatus] = useState("");

    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((c) => (!payer || c.payer === payer) && (!status || c.status === status) && (!text || [c.code, c.agent.name, c.contractCode, c.unitNumber, c.tenantName].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, payer, status]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("code", { header: ({ column }) => <ColumnHeader column={column} title="Commission" />, cell: ({ row }) => <span className="font-mono text-small font-semibold text-ink">{row.original.code}</span> }),
                col.display({ id: "agent", header: () => <span>Agent</span>, cell: ({ row }) => <span className="text-small font-medium text-ink">{row.original.agent.name}</span> }),
                col.accessor("contractCode", {
                    header: ({ column }) => <ColumnHeader column={column} title="Lease" />,
                    cell: ({ row: { original: c } }) => (
                        <div className="text-small">
                            {canOpenLease ? (
                                <Link href={`/contracts/${c.contractId}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                    {c.contractCode}
                                </Link>
                            ) : (
                                <span className="font-mono text-ink">{c.contractCode}</span>
                            )}
                            <p className="text-caption text-ink-3">
                                {c.tenantName} · {c.unitNumber}, {c.buildingName}
                            </p>
                        </div>
                    ),
                }),
                col.accessor("amount", {
                    header: ({ column }) => <ColumnHeader column={column} title="Amount" />,
                    cell: ({ row: { original: c } }) => (
                        <div className="text-small">
                            <p className="font-semibold text-ink">{formatMoney(c.amount)}</p>
                            <p className="text-caption text-ink-3">{c.termsText}</p>
                        </div>
                    ),
                }),
                col.accessor("payer", {
                    header: ({ column }) => <ColumnHeader column={column} title="Paid by" />,
                    cell: ({ row: { original: c } }) => (
                        <div className="text-small text-ink-2">
                            {PAYER_LABEL[c.payer]}
                            {c.payer === "OWNER" && c.status !== "CANCELLED" && (
                                <p className="text-caption text-ink-3">
                                    {c.invoice ? (
                                        <Link href={`/owner-invoices/${c.invoice.id}`} className="font-mono text-primary-600 hover:underline">
                                            {c.invoice.code}
                                        </Link>
                                    ) : (
                                        "Not invoiced yet"
                                    )}
                                </p>
                            )}
                        </div>
                    ),
                }),
                col.display({
                    id: "status",
                    header: () => <span>Status</span>,
                    cell: ({ row: { original: c } }) => (
                        <div>
                            <Badge tone={COMMISSION_STATUS_TONE[c.status]} dot>
                                {COMMISSION_STATUS_LABEL[c.status]}
                            </Badge>
                            {c.paidOn && (
                                <p className="text-caption text-ink-3">
                                    <FormattedDate value={c.paidOn} />
                                </p>
                            )}
                            {c.cancelReason && <p className="max-w-56 text-caption text-ink-3">{c.cancelReason}</p>}
                        </div>
                    ),
                }),
                col.display({ id: "actions", header: () => <span className="sr-only">Actions</span>, cell: ({ row }) => <CommissionActions commission={row.original} today={today} can={can} /> }),
            ]),
        [today, can, canOpenLease]
    );

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search commissions" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search agent, lease, unit" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Payers" value={payer} options={PAYER_OPTIONS} onChange={setPayer} />
                <FilterSelect label="Statuses" value={status} options={COMMISSION_STATUSES.map((value) => ({ value, label: COMMISSION_STATUS_LABEL[value] }))} onChange={setStatus} />
                <p className="ms-auto text-small font-medium text-ink-2">
                    {filtered.length} commission(s) · {formatMoney(filtered.reduce((sum, c) => sum + (c.status === "CANCELLED" ? 0 : Math.round(c.amount * 100)), 0) / 100)}
                </p>
            </div>
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(c) => c.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Handshake className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No commissions here</p>
                        <p className="text-small">One is made when a lease that names an agent is activated.</p>
                    </div>
                }
            />
        </>
    );
}
