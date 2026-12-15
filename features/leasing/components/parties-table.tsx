"use client";
/**
 * File: features/leasing/components/parties-table.tsx
 * Purpose: Owners & tenants list (Step 38b): code + name (person / company, contact person), ID (masked by the API —
 *          "•••1234"), phone, contracts as owner / tenant, status. Search and type filters narrow the rows the API sent.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, UsersRound } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { PARTY_TYPE_LABEL } from "../tones";
import type { Party } from "../types";

const col = columnHelper<Party>();

const columns = col.columns([
    col.accessor("name", {
        header: ({ column }) => <ColumnHeader column={column} title="Party" />,
        cell: ({ row }) => (
            <div>
                <Link href={`/leasing/parties/${row.original.id}`} className="font-semibold text-primary-600 hover:underline">
                    {row.original.name}
                </Link>
                <p className="text-caption text-ink-3">
                    <span className="font-mono">{row.original.code}</span> · {PARTY_TYPE_LABEL[row.original.type]}
                    {row.original.contactName && ` · contact ${row.original.contactName}`}
                </p>
            </div>
        ),
    }),
    col.display({
        id: "id",
        header: () => <span>ID / CR</span>,
        cell: ({ row }) => {
            const p = row.original;
            const id = p.type === "COMPANY" ? (p.crNumber ? `CR ${p.crNumber}` : p.contactIdNumber ? `${p.contactIdType} ${p.contactIdNumber}` : "—") : p.idNumber ? `${p.idType} ${p.idNumber}` : "—";
            return <span className="font-mono text-small text-ink-2">{id}</span>;
        },
    }),
    col.accessor("phone", {
        header: ({ column }) => <ColumnHeader column={column} title="Phone" />,
        cell: ({ getValue }) => <span dir="ltr" className="text-small text-ink-2">{getValue()}</span>,
    }),
    col.display({
        id: "contracts",
        header: () => <span>Contracts</span>,
        cell: ({ row }) => (
            <p className="text-small text-ink-2">
                {row.original.ownerContracts > 0 && <span className="me-3">Owner: {row.original.ownerContracts}</span>}
                {row.original.tenantContracts > 0 && <span>Tenant: {row.original.tenantContracts}</span>}
                {row.original.isAgent && <span className="ms-3">Agent{row.original.agentContracts > 0 && `: ${row.original.agentContracts}`}</span>}
                {row.original.ownerContracts + row.original.tenantContracts === 0 && !row.original.isAgent && <span className="text-ink-3">—</span>}
            </p>
        ),
    }),
    col.accessor("status", {
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ getValue }) => (
            <Badge tone={getValue() === "ACTIVE" ? "success" : "neutral"} dot>
                {getValue() === "ACTIVE" ? "Active" : "Inactive"}
            </Badge>
        ),
        meta: { className: "w-32" },
    }),
]);

const TYPE_OPTIONS = [
    { value: "INDIVIDUAL", label: "People" },
    { value: "COMPANY", label: "Companies" },
];

export default function PartiesTable({ data }: { data: Party[] }) {
    const [search, setSearch] = useState("");
    const [type, setType] = useState("");

    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((p) => (!type || p.type === type) && (!text || [p.code, p.name, p.nameAr ?? "", p.phone, p.contactName ?? ""].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, type]);

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search parties" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, code, phone" className={cn(inputClass, "h-9 w-60 ps-9")} />
                </div>
                <FilterSelect label="Types" value={type} options={TYPE_OPTIONS} onChange={setType} />
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(p) => p.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <UsersRound className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No parties here</p>
                        <p className="text-small">Owners and tenants are added here or from an enquiry.</p>
                    </div>
                }
            />
        </>
    );
}
