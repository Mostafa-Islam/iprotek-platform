"use client";
/**
 * File: features/maintenance/vendors/components/vendors-table.tsx
 * Purpose: Vendor list — filter bar (search, service, status) above the shared DataTable:
 *          code, name + contact person, services, phone / email, CR number, usage (parts / work orders),
 *          status, ⋯ actions.
 */
import { useMemo, useState } from "react";
import { Search, Truck } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import RatingLink from "@/features/ratings/components/rating-link";
import type { Average } from "@/features/ratings/types";
import { cn } from "@/lib/utils";
import { VENDOR_STATUS_LABEL, VENDOR_STATUS_OPTIONS, VENDOR_STATUS_TONE } from "../tones";
import type { Vendor, VendorPermissions, VendorService } from "../types";
import VendorRowActions from "./vendor-row-actions";

const col = columnHelper<Vendor>();

// Filter bar values ("" = all)
type Filters = { search: string; serviceId: string; status: string };
const NO_FILTERS: Filters = { search: "", serviceId: "", status: "" };

type VendorsTableProps = { data: Vendor[]; services: VendorService[]; can: VendorPermissions; showWorkOrders: boolean; ratings?: Record<string, Average> };

export default function VendorsTable({ data, services, can, showWorkOrders, ratings }: VendorsTableProps) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Rows after the filter bar
    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (v) =>
                (!filters.serviceId || v.services.some((s) => s.id === filters.serviceId)) &&
                (!filters.status || v.status === filters.status) &&
                (!text || [v.vendorCode, v.name, v.contactPerson ?? "", v.crNumber ?? ""].some((t) => t.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("vendorCode", {
                    header: ({ column }) => <ColumnHeader column={column} title="Code" />,
                    cell: ({ getValue }) => <span className="font-mono font-semibold text-ink">{getValue()}</span>,
                    meta: { className: "w-28" },
                }),

                // Name + contact person
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Vendor" />,
                    cell: ({ row }) => (
                        <div className="max-w-64">
                            <p className="truncate font-semibold text-ink">{row.original.name}</p>
                            <p className="truncate text-caption text-ink-3">{row.original.contactPerson ?? "No contact person"}</p>
                        </div>
                    ),
                }),

                // Services as small badges
                col.accessor((v) => v.services.map((s) => s.name).join(", "), {
                    id: "services",
                    header: () => <span>Services</span>,
                    cell: ({ row }) =>
                        row.original.services.length ? (
                            <div className="flex max-w-64 flex-wrap gap-1">
                                {row.original.services.map((s) => (
                                    <Badge key={s.id} tone={s.color}>
                                        {s.name}
                                    </Badge>
                                ))}
                            </div>
                        ) : (
                            <span className="text-small text-ink-3">Supplier only</span>
                        ),
                    enableSorting: false,
                }),

                // Phone + email (vendors are businesses → shown in full)
                col.display({
                    id: "contact",
                    header: () => <span>Contact</span>,
                    cell: ({ row }) => (
                        <div className="text-small">
                            <p dir="ltr" className="text-start">{row.original.phone}</p>
                            <p className="text-caption text-ink-3">{row.original.email ?? "-"}</p>
                        </div>
                    ),
                }),

                col.accessor((v) => v.crNumber ?? "", {
                    id: "crNumber",
                    header: () => <span>CR No.</span>,
                    cell: ({ getValue }) => (getValue() ? <span className="font-mono text-small">{getValue()}</span> : <span className="text-ink-3">-</span>),
                    enableSorting: false,
                }),

                // How much it is used (why delete may be blocked)
                col.display({
                    id: "usage",
                    header: () => <span>Used by</span>,
                    cell: ({ row }) => (
                        <p className="text-caption text-ink-2">
                            {row.original.workOrderCount} work order(s)
                            <br />
                            {row.original.partCount} part(s) · {row.original.receiptCount} receipt(s)
                        </p>
                    ),
                }),

                // Average of the residents' ratings (Step 43; only with ratings.view)
                ...(ratings
                    ? [
                          col.accessor((x) => ratings[x.id]?.average ?? 0, {
                              id: "rating",
                              header: ({ column }) => <ColumnHeader column={column} title="Rating" />,
                              cell: ({ row }) => <RatingLink rating={ratings[row.original.id]} by="vendorId" />,
                              meta: { className: "w-28" },
                          }),
                      ]
                    : []),
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ getValue }) => (
                        <Badge tone={VENDOR_STATUS_TONE[getValue()]} dot>
                            {VENDOR_STATUS_LABEL[getValue()]}
                        </Badge>
                    ),
                    meta: { className: "w-28" },
                }),

                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => <VendorRowActions vendor={row.original} services={services} can={can} showWorkOrders={showWorkOrders} />,
                    meta: { className: "w-20" },
                }),
            ]),
        [services, can, showWorkOrders, ratings]
    );

    const active = Object.values(filters).some(Boolean);
    const set = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search vendors" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search code, name, CR" className={cn(inputClass, "h-9 w-56 ps-9")} />
                </div>
                <FilterSelect label="Services" value={filters.serviceId} options={services.map((s) => ({ label: s.name, value: s.id }))} onChange={(v) => set("serviceId", v)} />
                <FilterSelect label="Statuses" value={filters.status} options={VENDOR_STATUS_OPTIONS} onChange={(v) => set("status", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            {/* ---------- Table ---------- */}
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(v) => v.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Truck className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No vendors found</p>
                        <p className="text-small">Try changing the filters or add a vendor.</p>
                    </div>
                }
            />
        </>
    );
}
