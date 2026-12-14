"use client";
/**
 * File: features/leasing/components/leasable-units-table.tsx
 * Purpose: Units for leasing (Step 38b): state chips with counts (Leased · Under offer · Vacant · Off market — the state
 *          comes from the API), filters, and a row per unit: unit + building / level, type + area, asking rent, the
 *          current lease (tenant, end date) or the open offer / pending lease, and "Leasing data" (leasing.edit).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { DoorOpen, Pencil, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import FormattedDate from "@/components/ui/formatted-date";
import { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { FURNISHING_LABEL, OFFER_STATUS_LABEL, UNIT_STATE_LABEL, UNIT_STATE_TONE } from "../tones";
import { UNIT_LEASING_STATES, type LeasableUnit, type UnitLeasingState } from "../types";
import LeasableUnitForm from "./leasable-unit-form";

const col = columnHelper<LeasableUnit>();

// urlFiltered = the API already filtered by ?state= (dashboard link) → the state chips would only count those rows: hidden
export default function LeasableUnitsTable({ data, canEdit, urlFiltered = false }: { data: LeasableUnit[]; canEdit: boolean; urlFiltered?: boolean }) {
    const [state, setState] = useState<UnitLeasingState | "">("");
    const [search, setSearch] = useState("");
    const [buildingId, setBuildingId] = useState("");
    const [editing, setEditing] = useState<LeasableUnit | null>(null);

    const buildings = useMemo(() => [...new Map(data.map((u) => [u.buildingId, `${u.buildingCode} · ${u.buildingName}`])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const inPlace = useMemo(() => data.filter((u) => !buildingId || u.buildingId === buildingId), [data, buildingId]);
    const counts = useMemo(() => Object.fromEntries(UNIT_LEASING_STATES.map((s) => [s, inPlace.filter((u) => u.state === s).length])) as Record<UnitLeasingState, number>, [inPlace]);
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return inPlace.filter((u) => (!state || u.state === state) && (!text || [u.number, u.type, u.lease?.tenantName ?? "", u.lease?.code ?? ""].some((v) => v.toLowerCase().includes(text))));
    }, [inPlace, state, search]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("number", {
                    header: ({ column }) => <ColumnHeader column={column} title="Unit" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-semibold text-ink">{row.original.number}</p>
                            <p className="text-caption text-ink-3">
                                {row.original.buildingCode} · {row.original.levelName}
                            </p>
                        </div>
                    ),
                }),
                col.accessor("type", {
                    header: ({ column }) => <ColumnHeader column={column} title="Type" />,
                    cell: ({ row }) => (
                        <div className="text-small text-ink-2">
                            <p className="capitalize">{row.original.type}</p>
                            <p className="text-caption text-ink-3">
                                {row.original.areaSqm !== undefined && `${row.original.areaSqm} m²`}
                                {row.original.furnishing && ` · ${FURNISHING_LABEL[row.original.furnishing]}`}
                                {row.original.parkingSpaces > 0 && ` · ${row.original.parkingSpaces} parking`}
                            </p>
                        </div>
                    ),
                }),
                col.accessor("askingRent", {
                    header: ({ column }) => <ColumnHeader column={column} title="Asking rent" />,
                    cell: ({ row }) => <span className="text-small text-ink">{row.original.askingRent !== undefined ? formatMoney(row.original.askingRent) : "—"}</span>,
                }),
                col.accessor("state", {
                    header: ({ column }) => <ColumnHeader column={column} title="Leasing" />,
                    cell: ({ row }) => {
                        const u = row.original;
                        return (
                            <div className="space-y-1 text-small">
                                <Badge tone={UNIT_STATE_TONE[u.state]} dot>
                                    {UNIT_STATE_LABEL[u.state]}
                                </Badge>
                                {u.lease && (
                                    <p className="text-caption text-ink-3">
                                        <Link href={`/contracts/${u.lease.id}`} className="font-mono text-primary-600 hover:underline">
                                            {u.lease.code}
                                        </Link>
                                        {u.lease.tenantName && ` · ${u.lease.tenantName}`} · ends <FormattedDate value={u.lease.endDate} />
                                    </p>
                                )}
                                {u.pendingLease && <p className="text-caption text-ink-3">Lease {u.pendingLease.code} being prepared</p>}
                                {u.openOffers.map((o) => (
                                    <p key={o.id} className="text-caption text-ink-3">
                                        <Link href={`/leasing/offers/${o.id}`} className="font-mono text-primary-600 hover:underline">
                                            {o.code}
                                        </Link>{" "}
                                        · {OFFER_STATUS_LABEL[o.status]}
                                    </p>
                                ))}
                                {!u.configured && u.state === "OFF_MARKET" && <p className="text-caption text-ink-3">Leasing data not set</p>}
                            </div>
                        );
                    },
                    meta: { className: "w-72" },
                }),
                col.display({
                    id: "actions",
                    header: () => <span className="sr-only">Actions</span>,
                    cell: ({ row }) =>
                        canEdit && (
                            <button type="button" onClick={() => setEditing(row.original)} className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-caption font-medium text-ink-2 hover:bg-bg">
                                <Pencil className="size-3.5" />
                                Leasing data
                            </button>
                        ),
                    meta: { className: "w-36" },
                }),
            ]),
        [canEdit]
    );

    return (
        <>
            {/* ---------- State chips (counts in the chosen building) ---------- */}
            <nav aria-label="Leasing state" className={cn("mb-4 flex flex-wrap gap-2", urlFiltered && "hidden")}>
                {(["", ...UNIT_LEASING_STATES] as const).map((s) => {
                    const on = s === state;
                    return (
                        <button
                            key={s || "all"}
                            type="button"
                            aria-pressed={on}
                            onClick={() => setState(s)}
                            className={cn("inline-flex h-9 items-center gap-2 rounded-full border px-4 text-small font-medium", on ? "border-primary-600 bg-primary-600 text-white" : "border-border bg-surface text-ink-2 hover:bg-bg")}
                        >
                            {s ? UNIT_STATE_LABEL[s] : "All"}
                            <span className={cn("rounded-full px-2 text-caption", on ? "bg-white/20" : "bg-bg")}>{s ? counts[s] : inPlace.length}</span>
                        </button>
                    );
                })}
            </nav>

            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search units" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search unit, type, tenant" className={cn(inputClass, "h-9 w-60 ps-9")} />
                </div>
                <FilterSelect label="Buildings" value={buildingId} options={buildings} onChange={setBuildingId} />
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(u) => u.id}
                pageSize={20}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <DoorOpen className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No units here</p>
                    </div>
                }
            />

            {editing && (
                <Modal open onClose={() => setEditing(null)} className="max-w-lg" icon={DoorOpen} title={`Leasing data · ${editing.number}`} description={`${editing.buildingName} · ${editing.levelName}`}>
                    <LeasableUnitForm unit={editing} onClose={() => setEditing(null)} />
                </Modal>
            )}
        </>
    );
}
