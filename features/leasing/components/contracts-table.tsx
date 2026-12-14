"use client";
/**
 * File: features/leasing/components/contracts-table.tsx
 * Purpose: Contracts list (Step 38b-2) — the rows the API sent for the chosen kind / expiry filter: code + kind, the
 *          place (unit(s) / whole building), parties, rent or fee, dates, status + THE expiry badge from the API, and the
 *          "tenant moved out" warning. Search, building and status filters narrow the rows.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Search, TriangleAlert } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import FormattedDate from "@/components/ui/formatted-date";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { contractAmount } from "../amounts";
import { CONTRACT_KIND_LABEL, CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE } from "../tones";
import { CONTRACT_STATUSES, type Contract } from "../types";
import ExpiryBadge from "./expiry-badge";

const col = columnHelper<Contract>();

const columns = col.columns([
    col.accessor("code", {
        header: ({ column }) => <ColumnHeader column={column} title="Contract" />,
        cell: ({ row }) => (
            <div>
                <Link href={`/contracts/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                    {row.original.code}
                </Link>
                <p className="text-caption text-ink-3">{CONTRACT_KIND_LABEL[row.original.kind]}</p>
            </div>
        ),
    }),
    col.display({
        id: "place",
        header: () => <span>Place</span>,
        cell: ({ row }) => (
            <div className="text-small">
                <p className="text-ink">{row.original.wholeBuilding ? "Whole building" : row.original.units.map((u) => u.number).join(", ")}</p>
                <p className="text-caption text-ink-3">{row.original.buildingName}</p>
            </div>
        ),
    }),
    col.display({
        id: "parties",
        header: () => <span>Parties</span>,
        cell: ({ row }) => (
            <div className="text-small">
                <p className="text-ink">{row.original.tenantParty?.name ?? row.original.ownerParty.name}</p>
                <p className="text-caption text-ink-3">{row.original.tenantParty ? `Landlord ${row.original.ownerParty.name}` : "Owner"}</p>
            </div>
        ),
    }),
    col.display({
        id: "amount",
        header: () => <span>Rent / fee</span>,
        cell: ({ row }) => <span className="text-small text-ink">{contractAmount(row.original)}</span>,
    }),
    col.accessor("endDate", {
        header: ({ column }) => <ColumnHeader column={column} title="Term" />,
        cell: ({ row }) => (
            <p className="text-small text-ink-2">
                <FormattedDate value={row.original.startDate} /> → <FormattedDate value={row.original.plannedEndDate ?? row.original.endDate} />
                {row.original.plannedEndDate && <span className="block text-caption text-warning-ink">Notice given</span>}
            </p>
        ),
    }),
    col.accessor("status", {
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => (
            <div className="space-y-1">
                <Badge tone={CONTRACT_STATUS_TONE[row.original.status]} dot>
                    {CONTRACT_STATUS_LABEL[row.original.status]}
                </Badge>
                <div>
                    <ExpiryBadge expiry={row.original.expiry} />
                </div>
                {row.original.residentWarning && (
                    <p className="flex items-center gap-1 text-caption font-medium text-danger-ink">
                        <TriangleAlert className="size-3.5" />
                        Tenant moved out
                    </p>
                )}
            </div>
        ),
        meta: { className: "w-48" },
    }),
]);

const STATUS_OPTIONS = CONTRACT_STATUSES.map((value) => ({ value, label: CONTRACT_STATUS_LABEL[value] }));

export default function ContractsTable({ data }: { data: Contract[] }) {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [buildingId, setBuildingId] = useState("");

    const buildings = useMemo(() => [...new Map(data.map((c) => [c.buildingId, `${c.buildingCode} · ${c.buildingName}`])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter(
            (c) =>
                (!status || c.status === status) &&
                (!buildingId || c.buildingId === buildingId) &&
                (!text || [c.code, c.ownerParty.name, c.tenantParty?.name ?? "", c.registrationNumber ?? "", ...c.units.map((u) => u.number)].some((v) => v.toLowerCase().includes(text)))
        );
    }, [data, search, status, buildingId]);

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search contracts" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search code, party, unit, registration" className={cn(inputClass, "h-9 w-72 ps-9")} />
                </div>
                <FilterSelect label="Buildings" value={buildingId} options={buildings} onChange={setBuildingId} />
                <FilterSelect label="Statuses" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(c) => c.id}
                rowClassName={(c) => (c.residentWarning || c.expiry.state === "ended" ? "bg-danger-soft/30" : undefined)}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <FileText className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No contracts here</p>
                        <p className="text-small">Make one from an accepted offer, or with “New Contract”.</p>
                    </div>
                }
            />
        </>
    );
}
