"use client";
/**
 * File: features/roles/components/roles-table.tsx
 * Purpose: Roles list — role + description, data scope, assigned admins,
 * permissions count, status and last updated, rendered with the shared DataTable.
 */
import { Lock, MoreHorizontal, ShieldCheck } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import { ALL_PERMISSIONS } from "@/config/modules";
import { SCOPE_INFO, type Role } from "../types";
import { formatDate } from "@/lib/format";
// A table row = the role + numbers prepared by the page
export type RoleRow = Role & { adminCount: number };

const col = columnHelper<RoleRow>();

const STATUS_OPTIONS = [
    { label: "Enabled", value: "enabled" },
    { label: "Disabled", value: "disabled" },
];

const columns = col.columns([
    // Role name + description
    col.accessor("name", {
        header: ({ column }) => <ColumnHeader column={column} title="Role" />,
        cell: ({ row }) => (
            <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-control bg-indigo-soft text-indigo">
                    {row.original.locked ? <Lock className="size-4" /> : <ShieldCheck className="size-4" />}
                </span>
                <div>
                    <p className="font-semibold text-ink">{row.original.name}</p>
                    <p className="max-w-md text-caption text-ink-3">{row.original.description}</p>
                </div>
            </div>
        ),
        filterFn: "includesString",
        meta: { filter: "text" },
    }),

    // Data scope
    col.accessor("scope", {
        header: ({ column }) => <ColumnHeader column={column} title="Scope" />,
        cell: ({ getValue }) => <Badge tone={getValue() === "all" ? "primary" : getValue() === "assigned" ? "teal" : "purple"}>{SCOPE_INFO[getValue()].label}</Badge>,
        meta: { className: "w-44" },
    }),

    // Number of admins using the role
    col.accessor("adminCount", {
        header: ({ column }) => <ColumnHeader column={column} title="Admins" />,
        cell: ({ getValue }) => <span className="tabular-nums">{getValue()} {getValue() === 1 ? "admin" : "admins"}</span>,
        meta: { className: "w-28" },
    }),

    // Permissions count ("*" = all)
    col.accessor((r) => (r.permissions.includes("*") ? ALL_PERMISSIONS.length : r.permissions.length), {
        id: "permissions",
        header: ({ column }) => <ColumnHeader column={column} title="Permissions" />,
        cell: ({ getValue }) => (
            <span className="tabular-nums">
                {getValue()} <span className="text-ink-3">/ {ALL_PERMISSIONS.length}</span>
            </span>
        ),
        meta: { className: "w-32" },
    }),

    // Status: locked roles are always enabled
    col.accessor((r) => (r.enabled ? "enabled" : "disabled"), {
        id: "status",
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) =>
            row.original.locked ? (
                <Badge tone="purple">Always Enabled</Badge>
            ) : row.original.enabled ? (
                <Badge tone="success" dot>Enabled</Badge>
            ) : (
                <Badge tone="neutral" dot>Disabled</Badge>
            ),
        filterFn: "equalsString",
        meta: { filter: "select", options: STATUS_OPTIONS, className: "w-36" },
    }),

    // Last updated
    col.accessor("updatedAt", {
        header: ({ column }) => <ColumnHeader column={column} title="Last Updated" />,
        cell: ({ getValue }) => formatDate(getValue()),
        meta: { className: "w-36" },
    }),

    // Actions (menu later)
    col.display({
        id: "actions",
        header: () => <span>Actions</span>,
        cell: () => (
            <button type="button" aria-label="More actions" className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                <MoreHorizontal className="size-4" />
            </button>
        ),
        meta: { className: "w-20" },
    }),
]);

export default function RolesTable({ data }: { data: RoleRow[] }) {
    return <DataTable columns={columns} data={data} getRowId={(r) => r.id} showTips={false} />;
}