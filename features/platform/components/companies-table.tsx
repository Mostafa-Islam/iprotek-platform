"use client";
/**
 * File: features/platform/components/companies-table.tsx
 * Purpose: Companies list of the Super Admin portal — filter bar (search, status, module) above the shared
 *          DataTable: code, name (+ Arabic name), status, active modules, users, buildings, created, "Open".
 *          compact = the overview's "latest companies" (no filters, no paging).
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { Building, ChevronRight, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import FormattedDate from "@/components/ui/formatted-date";
import { inputClass } from "@/components/ui/form/field";
import { SELLABLE_MODULES } from "@/config/platform";
import { cn } from "@/lib/utils";
import { COMPANY_STATUS_LABEL, COMPANY_STATUS_OPTIONS, COMPANY_STATUS_TONE } from "../tones";
import type { CompanyRow } from "../types";

const col = columnHelper<CompanyRow>();

// "maintenance" → "Asset & Maintenance"
const moduleLabel = (key: string) => SELLABLE_MODULES.find((m) => m.key === key)?.label ?? key;

// Column definitions — outside the component so they are created once
const columns = col.columns([
    col.accessor("code", {
        header: ({ column }) => <ColumnHeader column={column} title="Code" />,
        cell: ({ getValue }) => <span className="font-mono font-semibold text-ink">{getValue()}</span>,
        meta: { className: "w-28" },
    }),

    // Name + Arabic name
    col.accessor("name", {
        header: ({ column }) => <ColumnHeader column={column} title="Company" />,
        cell: ({ row }) => (
            <Link href={`/platform/companies/${row.original.id}`} className="block max-w-72 hover:text-primary-700">
                <p className="truncate font-semibold text-ink">{row.original.name}</p>
                {row.original.nameAr && (
                    // Aligned to the start under the English name; the Arabic text itself runs right-to-left
                    <p className="truncate text-start text-caption text-ink-3">
                        <bdi dir="rtl">{row.original.nameAr}</bdi>
                    </p>
                )}
            </Link>
        ),
    }),

    col.accessor("status", {
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ getValue }) => (
            <Badge tone={COMPANY_STATUS_TONE[getValue()]} dot>
                {COMPANY_STATUS_LABEL[getValue()]}
            </Badge>
        ),
        meta: { className: "w-28" },
    }),

    // Active sellable modules (core modules are always on → not shown)
    col.accessor((c) => c.modules.join(","), {
        id: "modules",
        header: () => <span>Modules</span>,
        cell: ({ row }) =>
            row.original.modules.length ? (
                <div className="flex flex-wrap gap-1">
                    {row.original.modules.map((m) => (
                        <Badge key={m} tone="indigo">
                            {moduleLabel(m)}
                        </Badge>
                    ))}
                </div>
            ) : (
                <span className="text-small text-ink-3">Core only</span>
            ),
        enableSorting: false,
    }),

    col.accessor("usersCount", {
        header: ({ column }) => <ColumnHeader column={column} title="Users" />,
        cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
        meta: { className: "w-24" },
    }),

    col.accessor("buildingsCount", {
        header: ({ column }) => <ColumnHeader column={column} title="Buildings" />,
        cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
        meta: { className: "w-28" },
    }),

    col.accessor("createdAt", {
        header: ({ column }) => <ColumnHeader column={column} title="Created" />,
        cell: ({ getValue }) => <FormattedDate value={getValue()} />,
        meta: { className: "w-32" },
    }),

    col.display({
        id: "open",
        header: () => <span className="sr-only">Open</span>,
        cell: ({ row }) => (
            <Link href={`/platform/companies/${row.original.id}`} aria-label={`Open ${row.original.name}`} className="grid size-8 place-items-center rounded-control text-ink-3 hover:bg-primary-50 hover:text-primary-700">
                <ChevronRight className="size-4 rtl:rotate-180" />
            </Link>
        ),
        meta: { className: "w-14" },
    }),
]);

// Filter bar values ("" = all)
type Filters = { search: string; status: string; module: string };
const NO_FILTERS: Filters = { search: "", status: "", module: "" };

export default function CompaniesTable({ data, compact = false }: { data: CompanyRow[]; compact?: boolean }) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Rows after the filter bar
    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (c) =>
                (!filters.status || c.status === filters.status) &&
                (!filters.module || c.modules.some((m) => m === filters.module)) &&
                (!text || [c.code, c.name, c.nameAr ?? ""].some((t) => t.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const active = Object.values(filters).some(Boolean);
    const set = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));
    const empty = (
        <div className="flex flex-col items-center gap-2">
            <Building className="size-8 text-ink-3" />
            <p className="font-medium text-ink">No companies found</p>
            <p className="text-small">Try changing the filters or add a company.</p>
        </div>
    );

    if (compact) return <DataTable columns={columns} data={data} getRowId={(c) => c.id} showTips={false} emptyState={empty} />;

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search companies" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search code or name" className={cn(inputClass, "h-9 w-56 ps-9")} />
                </div>
                <FilterSelect label="Statuses" value={filters.status} options={COMPANY_STATUS_OPTIONS} onChange={(v) => set("status", v)} />
                <FilterSelect label="Modules" value={filters.module} options={SELLABLE_MODULES.filter((m) => m.built).map((m) => ({ label: m.label, value: m.key }))} onChange={(v) => set("module", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            {/* ---------- Table ---------- */}
            <DataTable columns={columns} data={filtered} getRowId={(c) => c.id} emptyState={empty} />
        </>
    );
}
