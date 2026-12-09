"use client";
/**
 * File: features/audit-log/components/audit-log-table.tsx
 * Purpose: Audit rows in the shared DataTable: when, who (full name on one line, actor badge with a tooltip under it,
 *          e.g. "iProtek support visit"),
 *          action, record (type + code, linked to its page), summary, and "Details" → the before / after drawer.
 *          /audit-log: rows come one server page at a time → paginate={false} (all rows shown, ServerPagination
 *          below). compact = a record's history (up to 200 rows from the API, not server-paged) → browser paging of 10
 *          with the normal footer; no Record column.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { History, PanelRightOpen } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { ACTION_LABEL, ACTION_TONE, displayActorName, entityHref, entityLabel } from "../labels";
import type { AuditRow } from "../types";
import ActorBadge from "./actor-badge";
import AuditDetailsDrawer from "./audit-details-drawer";

const col = columnHelper<AuditRow>();

type AuditLogTableProps = {
    data: AuditRow[];
    compact?: boolean; // History tab of one record
};

export default function AuditLogTable({ data, compact = false }: AuditLogTableProps) {
    // Row shown in the drawer (null = closed)
    const [selected, setSelected] = useState<AuditRow | null>(null);

    // Columns use setSelected → built inside the component
    const columns = useMemo(
        () => [
            // ---------- When ----------
            col.accessor("createdAt", {
                header: () => <span>When</span>,
                cell: ({ row }) => (
                    <span className="whitespace-nowrap text-small text-ink-2">
                        <FormattedDate value={row.original.createdAt} time />
                    </span>
                ),
                meta: { className: "w-40" },
            }),

            // ---------- Who ----------
            col.accessor("actorName", {
                header: () => <span>Who</span>,
                cell: ({ row }) => (
                    // Name on one line (never cut), the badge under it
                    <div className="flex flex-col items-start gap-1">
                        <p className="font-medium whitespace-nowrap text-ink">{displayActorName(row.original.actorName, row.original.actorType)}</p>
                        <ActorBadge type={row.original.actorType} />
                    </div>
                ),
            }),

            // ---------- Action ----------
            col.accessor("action", {
                header: () => <span>Action</span>,
                cell: ({ row }) => <Badge tone={ACTION_TONE[row.original.action]}>{ACTION_LABEL[row.original.action]}</Badge>,
                meta: { className: "w-36" },
            }),

            // ---------- Record (hidden on a record's own History tab) ----------
            ...(compact
                ? []
                : [
                      col.accessor("entityCode", {
                          header: () => <span>Record</span>,
                          cell: ({ row }) => {
                              const href = entityHref(row.original.entityType, row.original.entityId);
                              return (
                                  <div className="whitespace-nowrap">
                                      <p className="text-small text-ink-3">{entityLabel(row.original.entityType)}</p>
                                      {row.original.entityCode &&
                                          (href ? (
                                              <Link href={href} className="font-mono text-small font-semibold text-primary-600 hover:underline">
                                                  {row.original.entityCode}
                                              </Link>
                                          ) : (
                                              <span className="font-mono text-small font-semibold">{row.original.entityCode}</span>
                                          ))}
                                  </div>
                              );
                          },
                      }),
                  ]),

            // ---------- Summary ----------
            col.accessor("summary", {
                header: () => <span>Summary</span>,
                cell: ({ row }) => <p className="line-clamp-2 max-w-md text-ink-2">{row.original.summary}</p>,
            }),

            // ---------- Details (drawer) ----------
            col.display({
                id: "details",
                header: () => <span className="sr-only">Details</span>,
                cell: ({ row }) => (
                    <button
                        type="button"
                        onClick={() => setSelected(row.original)}
                        className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-small font-medium text-primary-600 hover:bg-primary-50"
                    >
                        <PanelRightOpen className="size-4 rtl:rotate-180" />
                        Details
                    </button>
                ),
                meta: { className: "w-28 text-end" },
            }),
        ],
        [compact],
    );

    return (
        <>
            <DataTable
                columns={columns}
                data={data}
                getRowId={(r) => r.id}
                showTips={false}
                paginate={compact}
                pageSize={10}
                rowClassName={(r) => (r.actorType === "SUPPORT" ? "bg-warning-soft/40" : undefined)}
                emptyState={<EmptyState icon={History} title="No audit entries" description={compact ? "No changes have been recorded for this record yet." : "Nothing matches these filters."} />}
            />
            <AuditDetailsDrawer row={selected} onClose={() => setSelected(null)} />
        </>
    );
}
