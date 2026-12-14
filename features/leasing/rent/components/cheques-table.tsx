"use client";
/**
 * File: features/leasing/rent/components/cheques-table.tsx
 * Purpose: Post-dated cheques (Step 39) — the register (/cheques, rows of the chosen view from the API, with search and
 *          building filters) and the "Cheques" tab of a lease (compact: no lease column, no filters): number + bank, amount,
 *          cheque date, installment, status, why it must go back to the tenant, bounce reason, receipt, "⋯" actions (rent.edit).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Landmark, Search, Undo2 } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CHEQUE_STATUS_LABEL, CHEQUE_STATUS_TONE } from "../tones";
import type { Cheque } from "../types";
import ChequeActions from "./cheque-actions";

const col = columnHelper<Cheque>();

type ChequesTableProps = { data: Cheque[]; today: string; bankCharge?: number; canEdit: boolean; canOpenLease?: boolean; compact?: boolean };

export default function ChequesTable({ data, today, bankCharge, canEdit, canOpenLease = true, compact }: ChequesTableProps) {
    const [search, setSearch] = useState("");
    const [buildingId, setBuildingId] = useState("");

    const buildings = useMemo(() => [...new Map(data.map((c) => [c.buildingId, c.buildingName])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((c) => (!buildingId || c.buildingId === buildingId) && (!text || [c.chequeNumber, c.bankName, c.drawerName, c.contractCode, c.tenantName, c.unitNumber].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, buildingId]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("chequeNumber", {
                    header: ({ column }) => <ColumnHeader column={column} title="Cheque" />,
                    cell: ({ row: { original: c } }) => (
                        <div className="text-small">
                            <p className="font-mono font-semibold text-ink">{c.chequeNumber}</p>
                            <p className="text-caption text-ink-3">
                                {c.bankName} · {c.drawerName}
                            </p>
                            {c.replaces && <p className="text-caption text-ink-3">Replaces {c.replaces.chequeNumber}</p>}
                        </div>
                    ),
                }),
                ...(compact
                    ? []
                    : [
                          col.accessor("contractCode", {
                              header: ({ column }) => <ColumnHeader column={column} title="Lease" />,
                              cell: ({ row: { original: c } }) => (
                                  <div className="text-small">
                                      {canOpenLease ? (
                                          <Link href={`/contracts/${c.contractId}?tab=cheques`} className="font-mono font-semibold text-primary-600 hover:underline">
                                              {c.contractCode}
                                          </Link>
                                      ) : (
                                          <span className="font-mono text-ink">{c.contractCode}</span>
                                      )}
                                      <p className="text-ink">{c.tenantName}</p>
                                      <p className="text-caption text-ink-3">
                                          {c.unitNumber} · {c.buildingName}
                                      </p>
                                  </div>
                              ),
                          }),
                      ]),
                col.accessor("amount", {
                    header: ({ column }) => <ColumnHeader column={column} title="Amount" />,
                    cell: ({ row }) => <span className="text-small font-medium text-ink">{formatMoney(row.original.amount)}</span>,
                }),
                col.accessor("chequeDate", {
                    header: ({ column }) => <ColumnHeader column={column} title="Cheque date" />,
                    cell: ({ row: { original: c } }) => (
                        <div className="text-small text-ink-2">
                            <FormattedDate value={c.chequeDate} />
                            <p className="text-caption text-ink-3">
                                Installment {c.installmentNumber}
                                {!c.scheduled && " (planned)"}
                            </p>
                        </div>
                    ),
                }),
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row: { original: c } }) => (
                        <div className="space-y-1 text-caption text-ink-3">
                            <Badge tone={CHEQUE_STATUS_TONE[c.status]} dot>
                                {CHEQUE_STATUS_LABEL[c.status]}
                            </Badge>
                            {c.returnReason && (
                                <p className="flex items-center gap-1 font-medium text-warning-ink">
                                    <Undo2 className="size-3.5" />
                                    Return to tenant — {c.returnReason}
                                </p>
                            )}
                            {c.status === "DEPOSITED" && c.depositedOn && (
                                <p>
                                    On <FormattedDate value={c.depositedOn} />
                                </p>
                            )}
                            {c.bounceReason && (
                                <p className="text-danger-ink">
                                    {c.bounceReason}
                                    {c.bankCharge ? ` · bank charge ${formatMoney(c.bankCharge)}` : ""}
                                </p>
                            )}
                            {c.replacedBy && <p>By {c.replacedBy.chequeNumber}</p>}
                            {c.closeNote && <p>{c.closeNote}</p>}
                            {c.receipt && (
                                <Link href={`/rent/receipts/${c.receipt.id}`} className="font-mono text-primary-600 hover:underline">
                                    {c.receipt.code}
                                </Link>
                            )}
                        </div>
                    ),
                }),
                col.display({
                    id: "actions",
                    header: () => <span className="sr-only">Actions</span>,
                    cell: ({ row }) => <ChequeActions cheque={row.original} today={today} bankCharge={bankCharge} canEdit={canEdit} />,
                    meta: { className: "w-14" },
                }),
            ]),
        [today, bankCharge, canEdit, canOpenLease, compact]
    );

    return (
        <>
            {!compact && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                    <div className="relative">
                        <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                        <input aria-label="Search cheques" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search number, bank, tenant, unit" className={cn(inputClass, "h-9 w-72 ps-9")} />
                    </div>
                    <FilterSelect label="Buildings" value={buildingId} options={buildings} onChange={setBuildingId} />
                    <p className="ms-auto text-small font-medium text-ink-2">
                        {filtered.length} cheque(s) · {formatMoney(filtered.reduce((a, c) => a + Math.round(c.amount * 100), 0) / 100)}
                    </p>
                </div>
            )}
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(c) => c.id}
                rowClassName={(c) => (c.status === "BOUNCED" ? "bg-danger-soft/30" : undefined)}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Landmark className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No cheques here</p>
                        <p className="text-small">Cheques are received on the lease (Cheques tab).</p>
                    </div>
                }
            />
        </>
    );
}
