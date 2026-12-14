"use client";
/**
 * File: features/leasing/rent/components/deposits-table.tsx
 * Purpose: Deposits list of /deposits (Step 39): booking (offers) and security (leases) deposits the API sent for the chosen
 *          view — tenant / prospect, lease or offer, agreed, held, state. Money is handled on the lease / offer page.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { PiggyBank, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { depositBadge } from "../tones";
import type { DepositRow } from "../types";

const col = columnHelper<DepositRow>();
const KIND = { BOOKING: "Booking", SECURITY: "Security" } as const;
const hrefOf = (d: DepositRow) => (d.contract ? `/contracts/${d.contract.id}` : `/leasing/offers/${d.offer!.id}`);

export default function DepositsTable({ data, canOpenLease }: { data: DepositRow[]; canOpenLease: boolean }) {
    const [search, setSearch] = useState("");
    const [kind, setKind] = useState("");

    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((d) => (!kind || d.kind === kind) && (!text || [d.partyName, d.unitNumber, d.buildingName, d.contract?.code ?? d.offer?.code ?? ""].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, kind]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("partyName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Tenant / prospect" />,
                    cell: ({ row: { original: d } }) => (
                        <div className="text-small">
                            <p className="font-medium text-ink">{d.partyName}</p>
                            <p className="text-caption text-ink-3">
                                {d.unitNumber} · {d.buildingName}
                            </p>
                        </div>
                    ),
                }),
                col.display({
                    id: "code",
                    header: () => <span>Lease / offer</span>,
                    cell: ({ row: { original: d } }) => {
                        const code = d.contract?.code ?? d.offer?.code;
                        return canOpenLease ? (
                            <Link href={hrefOf(d)} className="font-mono text-small font-semibold text-primary-600 hover:underline">
                                {code}
                            </Link>
                        ) : (
                            <span className="font-mono text-small text-ink">{code}</span>
                        );
                    },
                }),
                col.accessor("kind", { header: ({ column }) => <ColumnHeader column={column} title="Kind" />, cell: ({ row }) => <span className="text-small text-ink-2">{KIND[row.original.kind]}</span> }),
                col.display({ id: "agreed", header: () => <span>Agreed</span>, cell: ({ row }) => <span className="text-small text-ink-2">{row.original.agreedAmount !== undefined ? formatMoney(row.original.agreedAmount) : "—"}</span> }),
                col.accessor("heldAmount", { header: ({ column }) => <ColumnHeader column={column} title="Held" />, cell: ({ row }) => <span className="text-small font-semibold text-ink">{formatMoney(row.original.heldAmount)}</span> }),
                col.display({
                    id: "state",
                    header: () => <span>State</span>,
                    cell: ({ row }) => {
                        const badge = depositBadge(row.original);
                        return <Badge tone={badge.tone}>{badge.label}</Badge>;
                    },
                }),
            ]),
        [canOpenLease]
    );

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search deposits" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, unit, code" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Kinds" value={kind} options={[{ value: "SECURITY", label: "Security" }, { value: "BOOKING", label: "Booking" }]} onChange={setKind} />
                <p className="ms-auto text-small font-medium text-ink-2">
                    {filtered.length} deposit(s) · {formatMoney(filtered.reduce((a, d) => a + Math.round(d.heldAmount * 100), 0) / 100)} held
                </p>
            </div>
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(d) => d.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <PiggyBank className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No deposits here</p>
                        <p className="text-small">Deposits are received on an accepted offer or on a lease.</p>
                    </div>
                }
            />
        </>
    );
}
