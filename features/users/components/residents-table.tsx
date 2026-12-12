"use client";
/**
 * File: features/users/components/residents-table.tsx
 * Purpose: Residents list — "Members" / "Non-members" tabs (has the mobile app or not),
 *          a filter bar above the table (building → level → unit cascade, type, status),
 *          and the shared DataTable: name + type, unit / level / building, masked contact,
 *          tags, status, ⋯ actions. The name opens the resident page (/users/<id>, Step 34); a "Documents: 1 expired"
 *          badge shows when the API sent document counts (resident-documents.view).
 *          The filter bar filters the rows before the table (DataTable column filters can't cascade).
 *          compact = unit detail page: no tabs and no filter bar (all rows are one unit's).
 */
import FormattedDate from "@/components/ui/formatted-date";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Users } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import FilterSelect from "@/components/ui/filter-select";
import { selectColumn } from "@/components/ui/data-table/select-column";
import { columnHelper } from "@/components/ui/data-table/features";
import { avatarColor, initials, maskEmail, maskPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RESIDENT_STATUS_LABEL, RESIDENT_STATUS_OPTIONS, RESIDENT_STATUS_TONE, RESIDENT_TYPE_OPTIONS, RESIDENT_TYPE_TONE } from "../tones";
import { RESIDENT_TYPE_INFO, type Resident } from "../types";
import type { LocationLists } from "./resident-form";
import { residentHref } from "../paths";
import DocumentAlertBadge from "./document-alert-badge";
import ResidentRowActions from "./resident-row-actions";
import PortalBadge from "@/features/auth/components/portal-badge";
import type { PortalRoleOption } from "@/features/auth/portal";

const col = columnHelper<Resident>();

// Filter bar values ("" = all)
type Filters = { buildingId: string; levelId: string; unitId: string; type: string; status: string };
const NO_FILTERS: Filters = { buildingId: "", levelId: "", unitId: "", type: "", status: "" };

type ResidentsTableProps = LocationLists & {
    roles?: PortalRoleOption[]; // given → portal access in the ⋯ menu
    data: Resident[];
    compact?: boolean;
};

export default function ResidentsTable({ data, buildings, levels, units, roles, compact = false }: ResidentsTableProps) {
    const [tab, setTab] = useState<"members" | "non-members">("members");
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // ---------- Filter bar options (cascade: building → level → unit) ----------
    const levelOptions = levels.filter((l) => l.buildingId === filters.buildingId).sort((a, b) => b.order - a.order);
    const unitOptions = units.filter((u) => u.levelId === filters.levelId && u.category === "unit");

    // Change one filter; a parent change clears its children
    const setFilter = (key: keyof Filters, value: string) =>
        setFilters((f) => ({
            ...f,
            [key]: value,
            ...(key === "buildingId" && { levelId: "", unitId: "" }),
            ...(key === "levelId" && { unitId: "" }),
        }));

    // Rows after the filter bar, then split by tab
    const filtered = useMemo(
        () =>
            data.filter(
                (r) =>
                    (!filters.buildingId || r.buildingId === filters.buildingId) &&
                    (!filters.levelId || r.levelId === filters.levelId) &&
                    (!filters.unitId || r.unitId === filters.unitId) &&
                    (!filters.type || r.type === filters.type) &&
                    (!filters.status || r.status === filters.status)
            ),
        [data, filters]
    );
    const members = useMemo(() => filtered.filter((r) => r.appMember), [filtered]);
    const nonMembers = useMemo(() => filtered.filter((r) => !r.appMember), [filtered]);

    // Columns depend on the lists passed to the Edit form in the ⋯ menu
    const columns = useMemo(
        () =>
            col.columns([
                selectColumn<Resident>(),

                // Avatar + name + type badge
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Name" />,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-3">
                            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-small font-semibold text-white", avatarColor(row.original.name))}>
                                {initials(row.original.name)}
                            </span>
                            <div>
                                <p className="flex items-center gap-2 font-semibold text-ink">
                                    <Link href={residentHref(row.original.id)} className="hover:text-primary-600 hover:underline">
                                        {row.original.name}
                                    </Link>
                                    <PortalBadge status={row.original.portal} />
                                </p>
                                <div className="flex flex-wrap items-center gap-1">
                                    <Badge tone={RESIDENT_TYPE_TONE[row.original.type]}>{RESIDENT_TYPE_INFO[row.original.type].label}</Badge>
                                    <DocumentAlertBadge summary={row.original.documents} />
                                </div>
                            </div>
                        </div>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text" },
                }),

                // Unit number, then level and building under it
                col.accessor("unitNumber", {
                    header: ({ column }) => <ColumnHeader column={column} title="Unit" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-mono font-semibold text-ink">{row.original.unitNumber}</p>
                            <p className="text-caption text-ink-3">
                                {row.original.levelName} • {row.original.buildingName}
                            </p>
                        </div>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text", className: "w-36" },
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

                // Tags
                col.accessor((r) => r.tags.join(", "), {
                    id: "tags",
                    header: () => <span>Tags</span>,
                    cell: ({ row }) =>
                        row.original.tags.length ? (
                            <div className="flex flex-wrap gap-1">
                                {row.original.tags.map((t) => (
                                    <Badge key={t}>{t}</Badge>
                                ))}
                            </div>
                        ) : (
                            <span className="text-ink-3">-</span>
                        ),
                    enableSorting: false,
                }),

                // Status + date it last changed
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div>
                            <Badge tone={RESIDENT_STATUS_TONE[row.original.status]} dot>
                                {RESIDENT_STATUS_LABEL[row.original.status]}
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
                    cell: ({ row }) => <ResidentRowActions resident={row.original} buildings={buildings} levels={levels} units={units} roles={roles} />,
                    meta: { className: "w-20" },
                }),
            ]),
        [buildings, levels, units, roles]
    );

    // Tab button style (same as the Units table)
    const tabClass = (active: boolean) =>
        cn(
            "-mb-px border-b-2 px-4 pb-3 font-medium transition-colors",
            active ? "border-primary-600 text-primary-600" : "border-transparent text-ink-2 hover:text-ink"
        );

    // Small select used in the filter bar
    const select = (key: keyof Filters, label: string, options: { label: string; value: string }[]) => (
        <FilterSelect label={label} value={filters[key]} options={options} onChange={(v) => setFilter(key, v)} />
    );

    const table = (rows: Resident[]) => (
        <DataTable
            // "key" resets sorting / page when switching tabs
            key={compact ? "all" : tab}
            columns={columns}
            data={rows}
            getRowId={(r) => r.id}
            showTips={!compact}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <Users className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No users found</p>
                    <p className="text-small">{compact ? "Add an owner or tenant to this unit." : "Try changing the filters or add a new user."}</p>
                </div>
            }
        />
    );

    // Unit detail page: just the table
    if (compact) return table(data);

    const activeFilters = Object.values(filters).some(Boolean);

    return (
        <>
            {/* ---------- Tabs ---------- */}
            <div className="mb-4 flex gap-2 border-b border-border">
                <button type="button" className={tabClass(tab === "members")} onClick={() => setTab("members")}>
                    Members ({members.length})
                </button>
                <button type="button" className={tabClass(tab === "non-members")} onClick={() => setTab("non-members")}>
                    Non-members ({nonMembers.length})
                </button>
            </div>

            {/* ---------- Filter bar (cascading location + type + status) ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                {select("buildingId", "Buildings", buildings.map((b) => ({ label: b.name, value: b.id })))}
                {filters.buildingId && select("levelId", "Levels", levelOptions.map((l) => ({ label: l.name, value: l.id })))}
                {filters.levelId && select("unitId", "Units", unitOptions.map((u) => ({ label: u.code ?? u.name, value: u.id })))}
                {select("type", "Types", RESIDENT_TYPE_OPTIONS)}
                {select("status", "Statuses", RESIDENT_STATUS_OPTIONS)}
                {activeFilters && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            {/* ---------- Table ---------- */}
            {table(tab === "members" ? members : nonMembers)}
        </>
    );
}
