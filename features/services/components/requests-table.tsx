"use client";
/**
 * File: features/services/components/requests-table.tsx
 * Purpose: Service requests (office and technicians, Step 43) — the rows of the chosen view, already filtered by the API — with a filter
 *          bar (search, service, building, status) above the shared DataTable and the ⋯ steps.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ConciergeBell, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { priceText, REQUEST_STATUS_LABEL, REQUEST_STATUS_OPTIONS, REQUEST_STATUS_TONE, visitText } from "../tones";
import type { RequestCan, RequestFormOptions, ServiceRequest } from "../types";
import RequestActions from "./request-actions";

const col = columnHelper<ServiceRequest>();
const NO_FILTERS = { search: "", serviceId: "", buildingId: "", status: "" };

export default function RequestsTable({ data, can, options }: { data: ServiceRequest[]; can: RequestCan; options: RequestFormOptions }) {
    const tz = useTimeZone();
    const [filters, setFilters] = useState(NO_FILTERS);
    const set = (key: keyof typeof NO_FILTERS, value: string) => setFilters((f) => ({ ...f, [key]: value }));

    const choices = (key: "serviceId" | "buildingId", label: "serviceName" | "buildingName") => [...new Map(data.map((r) => [r[key], r[label]])).entries()].map(([value, text]) => ({ value, label: text }));
    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (r) =>
                (!filters.serviceId || r.serviceId === filters.serviceId) &&
                (!filters.buildingId || r.buildingId === filters.buildingId) &&
                (!filters.status || r.status === filters.status) &&
                (!text || [r.code, r.residentName, r.unitNumber, r.serviceName, r.assigneeName ?? "", r.carPlate ?? ""].some((v) => v.toLowerCase().includes(text))),
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("startsAt", {
                    header: ({ column }) => <ColumnHeader column={column} title="When" />,
                    cell: ({ row: { original: r } }) => <p className="min-w-44 font-semibold text-ink">{visitText(r.startsAt, r.endsAt, tz)}</p>,
                }),
                col.accessor("code", {
                    header: ({ column }) => <ColumnHeader column={column} title="Request" />,
                    cell: ({ row: { original: r } }) => (
                        <div>
                            <Link href={`/service-requests/${r.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                {r.code}
                            </Link>
                            <p className="text-caption text-ink-3">{r.serviceName}</p>
                        </div>
                    ),
                }),
                col.accessor("residentName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Resident" />,
                    cell: ({ row: { original: r } }) => (
                        <div className="text-small">
                            <p className="text-ink">{r.residentName}</p>
                            <p className="text-caption text-ink-3">
                                {r.unitNumber} · {r.buildingName}
                                {r.carPlate && ` · ${r.carPlate} at ${r.parkingSpot}`}
                            </p>
                        </div>
                    ),
                }),
                col.accessor((r) => r.assigneeName ?? "", {
                    id: "assignee",
                    header: ({ column }) => <ColumnHeader column={column} title="Assigned to" />,
                    cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue() || "—"}</span>,
                }),
                col.accessor((r) => r.price ?? 0, {
                    id: "price",
                    header: ({ column }) => <ColumnHeader column={column} title="Price" />,
                    cell: ({ row: { original: r } }) => (
                        <div className="text-small whitespace-nowrap">
                            {priceText(r.price)}
                            {r.charged && <p className="text-caption text-success-ink">Charged</p>}
                        </div>
                    ),
                    meta: { className: "w-32" },
                }),
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ getValue }) => (
                        <Badge tone={REQUEST_STATUS_TONE[getValue()]} dot>
                            {REQUEST_STATUS_LABEL[getValue()]}
                        </Badge>
                    ),
                    meta: { className: "w-44" },
                }),
                col.display({
                    id: "actions",
                    header: () => <span className="sr-only">Actions</span>,
                    cell: ({ row }) => <RequestActions request={row.original} can={can} options={options} variant="menu" />,
                    meta: { className: "w-14" },
                }),
            ]),
        [tz, can, options],
    );

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search service requests" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search code, resident, unit, plate" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Services" value={filters.serviceId} options={choices("serviceId", "serviceName")} onChange={(v) => set("serviceId", v)} />
                <FilterSelect label="Buildings" value={filters.buildingId} options={choices("buildingId", "buildingName")} onChange={(v) => set("buildingId", v)} />
                <FilterSelect label="Statuses" value={filters.status} options={REQUEST_STATUS_OPTIONS} onChange={(v) => set("status", v)} />
                {Object.values(filters).some(Boolean) && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(r) => r.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <ConciergeBell className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No service requests here</p>
                        <p className="text-small">Residents order services from their portal.</p>
                    </div>
                }
            />
        </>
    );
}
