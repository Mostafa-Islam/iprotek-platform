"use client";
/**
 * File: features/admins/components/admins-table.tsx
 * Purpose: Admins list — avatar + name + job title, role, building access,
 * masked contact info, tags, status, last login, ⋯ actions (shared DataTable).
 */
import FormattedDate from "@/components/ui/formatted-date";
import { useMemo } from "react";
import { UserCog } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { selectColumn } from "@/components/ui/data-table/select-column";
import { columnHelper } from "@/components/ui/data-table/features";
import { avatarColor, initials, maskEmail, maskPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Building } from "@/features/locations/types";
import type { DataScope, Role } from "@/features/roles/types";
import type { Admin } from "../types";
import AdminRowActions from "./admin-row-actions";

// A table row = the admin + names prepared by the page
export type AdminRow = Admin & { roleName: string; roleScope: DataScope; buildingNames: string[] };

const col = columnHelper<AdminRow>();

const STATUS_OPTIONS = [
    { label: "Active", value: "active" },
    { label: "Pending activation", value: "pending" },
    { label: "Inactive", value: "inactive" },
];

type AdminsTableProps = {
    data: AdminRow[];
    roleOptions: { label: string; value: string }[];
    roles: Role[];          // passed to the Edit form in the ⋯ menu
    buildings: Building[];  // passed to the Edit form in the ⋯ menu
};

export default function AdminsTable({ data, roleOptions, roles, buildings }: AdminsTableProps) {
    // Columns depend on props (role filter + Edit form data), so they are memoized inside the component
    const columns = useMemo(
        () =>
            col.columns([
                selectColumn<AdminRow>(),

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
                                    {/* Login of a staff member (Staff → Give portal access) */}
                                    {row.original.staffEmployeeId && <Badge tone="teal">Staff • {row.original.staffEmployeeId}</Badge>}
                                    {row.original.residentUnit && <Badge tone="indigo">Resident • {row.original.residentUnit}</Badge>}
                                </p>
                                <p className="text-caption text-ink-3">{row.original.jobTitle}</p>
                            </div>
                        </div>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text" },
                }),

                // Role (filter by role name)
                col.accessor("roleName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Role" />,
                    cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
                    filterFn: "equalsString",
                    meta: { filter: "select", options: roleOptions },
                }),

                // Building access — "All buildings" when the role sees everything
                col.accessor((a) => (a.roleScope === "all" ? "All buildings" : a.buildingNames.join(", ")), {
                    id: "buildings",
                    header: () => <span>Building Access</span>,
                    cell: ({ row }) =>
                        row.original.roleScope === "all" ? (
                            <Badge tone="primary">All buildings</Badge>
                        ) : row.original.buildingNames.length === 0 ? (
                            <span className="text-caption text-danger-ink">None assigned</span>
                        ) : (
                            <div className="flex flex-wrap gap-1">
                                {row.original.buildingNames.slice(0, 2).map((n) => (
                                    <Badge key={n} tone="teal">
                                        {n}
                                    </Badge>
                                ))}
                                {row.original.buildingNames.length > 2 && <Badge>+{row.original.buildingNames.length - 2}</Badge>}
                            </div>
                        ),
                    enableSorting: false,
                }),

                // Contact info (masked for privacy; "-" when there is no phone)
                col.display({
                    id: "contact",
                    header: () => <span>Contact Info</span>,
                    cell: ({ row }) => (
                        <div className="text-small">
                            <p>{row.original.phone ? maskPhone(row.original.phone) : "-"}</p>
                            <p className="text-caption text-ink-3">{maskEmail(row.original.email)}</p>
                        </div>
                    ),
                }),

                // Tags
                col.accessor((a) => a.tags.join(", "), {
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
                    filterFn: "includesString",
                    meta: { filter: "text", className: "w-32" },
                }),

                // Status + date it changed
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div>
                            {row.original.status === "active" && <Badge tone="success" dot>Active</Badge>}
                            {row.original.status === "pending" && <Badge tone="warning" dot>Pending</Badge>}
                            {row.original.status === "inactive" && <Badge tone="neutral" dot>Inactive</Badge>}
                            <p className="mt-1 text-caption text-ink-3"><FormattedDate value={row.original.statusDate} /></p>
                        </div>
                    ),
                    filterFn: "equalsString",
                    meta: { filter: "select", options: STATUS_OPTIONS, className: "w-36" },
                }),

                // Last login
                col.accessor((a) => a.lastLogin ?? "", {
                    id: "lastLogin",
                    header: ({ column }) => <ColumnHeader column={column} title="Last Login" />,
                    cell: ({ getValue }) => (getValue() ? <span className="text-small"><FormattedDate value={getValue()!} time /></span> : <span className="text-caption text-ink-3">Never</span>),
                    meta: { className: "w-40" },
                }),

                // ⋯ menu: edit / resend link / activate / deactivate / delete
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => <AdminRowActions admin={row.original} roles={roles} buildings={buildings} />,
                    meta: { className: "w-20" },
                }),
            ]),
        [roleOptions, roles, buildings]
    );

    return (
        <DataTable
            columns={columns}
            data={data}
            getRowId={(a) => a.id}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <UserCog className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No admins found</p>
                </div>
            }
        />
    );
} 