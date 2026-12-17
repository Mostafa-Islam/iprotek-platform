"use client";
/**
 * File: features/staff/components/staff-table.tsx
 * Purpose: Staff list — filter bar (building, skill, status) above the shared DataTable:
 *          employee ID, name + job title (+ 🔑 Portal badge), department, skills, buildings, masked contact,
 *          status, ⋯ actions.
 */
import FormattedDate from "@/components/ui/formatted-date";
import { useMemo, useState } from "react";
import { HardHat } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { selectColumn } from "@/components/ui/data-table/select-column";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import type { Building } from "@/features/locations/types";
import { avatarColor, initials, maskEmail, maskPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { STAFF_SKILL_OPTIONS, STAFF_STATUS_LABEL, STAFF_STATUS_OPTIONS, STAFF_STATUS_TONE } from "../tones";
import PortalBadge from "@/features/auth/components/portal-badge";
import type { PortalRoleOption } from "@/features/auth/portal";
import type { Staff } from "../types";
import RatingLink from "@/features/ratings/components/rating-link";
import type { Average } from "@/features/ratings/types";
import StaffRowActions from "./staff-row-actions";

const col = columnHelper<Staff>();

// Filter bar values ("" = all)
type Filters = { buildingId: string; skill: string; status: string };
const NO_FILTERS: Filters = { buildingId: "", skill: "", status: "" };

type StaffTableProps = {
    data: Staff[];
    buildings: Building[];
    roles?: PortalRoleOption[]; // given → portal access in the ⋯ menu
    showWorkOrders?: boolean;   // Maintenance module + work-orders.view
    ratings?: Record<string, Average>; // ratings.view: staff id → average (Step 43)
};

export default function StaffTable({ data, buildings, roles, showWorkOrders = false, ratings }: StaffTableProps) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Rows after the filter bar
    const filtered = useMemo(
        () =>
            data.filter(
                (s) =>
                    (!filters.buildingId || s.buildings.some((b) => b.id === filters.buildingId)) &&
                    (!filters.skill || s.skills.some((k) => k === filters.skill)) &&
                    (!filters.status || s.status === filters.status)
            ),
        [data, filters]
    );

    // Columns depend on the building list passed to the Edit form in the ⋯ menu
    const columns = useMemo(
        () =>
            col.columns([
                selectColumn<Staff>(),

                // EMP-0001
                col.accessor("employeeId", {
                    header: ({ column }) => <ColumnHeader column={column} title="Employee ID" />,
                    cell: ({ getValue }) => <span className="font-mono font-semibold text-ink">{getValue()}</span>,
                    filterFn: "includesString",
                    meta: { filter: "text", className: "w-32" },
                }),

                // Avatar + name + job title
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Name" />,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-3">
                            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-small font-semibold text-white", avatarColor(row.original.name))}>
                                {initials(row.original.name)}
                            </span>
                            <div>
                                <p className="flex items-center gap-2 font-semibold text-ink">
                                    {row.original.name}
                                    {/* 🔑 Has (or had) a portal login */}
                                    <PortalBadge status={row.original.portal} />
                                </p>
                                <p className="text-caption text-ink-3">{row.original.jobTitle}</p>
                            </div>
                        </div>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text" },
                }),

                col.accessor("department", {
                    header: ({ column }) => <ColumnHeader column={column} title="Department" />,
                }),

                // Skills as small badges
                col.accessor((s) => s.skills.join(", "), {
                    id: "skills",
                    header: () => <span>Skills</span>,
                    cell: ({ row }) =>
                        row.original.skills.length ? (
                            <div className="flex max-w-56 flex-wrap gap-1">
                                {row.original.skills.map((k) => (
                                    <Badge key={k} tone="primary">
                                        {k}
                                    </Badge>
                                ))}
                            </div>
                        ) : (
                            <span className="text-ink-3">-</span>
                        ),
                    enableSorting: false,
                }),

                // First building + "+2 more"
                col.accessor((s) => s.buildings.map((b) => b.name).join(", "), {
                    id: "buildings",
                    header: () => <span>Buildings</span>,
                    cell: ({ row }) => {
                        const list = row.original.buildings;
                        if (!list.length) return <span className="text-ink-3">-</span>;
                        return (
                            <span className="text-small" title={list.map((b) => b.name).join(", ")}>
                                {list[0].name}
                                {list.length > 1 && <span className="text-ink-3"> +{list.length - 1} more</span>}
                            </span>
                        );
                    },
                    enableSorting: false,
                }),

                // Contact info (masked for privacy)
                col.display({
                    id: "contact",
                    header: () => <span>Contact Info</span>,
                    cell: ({ row }) => (
                        <div className="text-small">
                            <p>{maskPhone(row.original.phone)}</p>
                            <p className="text-caption text-ink-3">{row.original.email ? maskEmail(row.original.email) : "-"}</p>
                        </div>
                    ),
                }),

                // Status + date it last changed
                // Average of the residents' ratings (Step 43; only with ratings.view)
                ...(ratings
                    ? [
                          col.accessor((x) => ratings[x.id]?.average ?? 0, {
                              id: "rating",
                              header: ({ column }) => <ColumnHeader column={column} title="Rating" />,
                              cell: ({ row }) => <RatingLink rating={ratings[row.original.id]} by="staffId" />,
                              meta: { className: "w-28" },
                          }),
                      ]
                    : []),
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div>
                            <Badge tone={STAFF_STATUS_TONE[row.original.status]} dot>
                                {STAFF_STATUS_LABEL[row.original.status]}
                            </Badge>
                            <p className="mt-1 text-caption text-ink-3"><FormattedDate value={row.original.statusDate} /></p>
                        </div>
                    ),
                    meta: { className: "w-32" },
                }),

                // ⋯ menu: edit / activate / deactivate / delete
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => <StaffRowActions staff={row.original} buildings={buildings} roles={roles} showWorkOrders={showWorkOrders} />,
                    meta: { className: "w-20" },
                }),
            ]),
        [buildings, roles, showWorkOrders, ratings]
    );

    const activeFilters = Object.values(filters).some(Boolean);
    const setFilter = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildings.map((b) => ({ label: b.name, value: b.id }))} onChange={(v) => setFilter("buildingId", v)} />
                <FilterSelect label="Skills" value={filters.skill} options={STAFF_SKILL_OPTIONS} onChange={(v) => setFilter("skill", v)} />
                <FilterSelect label="Statuses" value={filters.status} options={STAFF_STATUS_OPTIONS} onChange={(v) => setFilter("status", v)} />
                {activeFilters && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            {/* ---------- Table ---------- */}
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(s) => s.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <HardHat className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No staff found</p>
                        <p className="text-small">Try changing the filters or add a staff member.</p>
                    </div>
                }
            />
        </>
    );
}
