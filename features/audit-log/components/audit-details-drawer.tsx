"use client";
/**
 * File: features/audit-log/components/audit-details-drawer.tsx
 * Purpose: Side drawer with one audit row: who (name + actor badge with tooltip; "iProtek support visit" with the
 *          visit's mode and reason), when,
 *          action, record (link to its page), summary, IP, and the before → after table of the changed fields.
 *          The API already removed secrets and masked ID numbers ("•••") — shown as they are.
 *          Built on the native <dialog> like components/ui/modal.tsx (Esc, click outside, focus).
 */
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, ShieldAlert, X } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import { ACTION_LABEL, ACTION_TONE, displayActorName, entityHref, entityLabel, fieldLabel } from "../labels";
import type { AuditChange, AuditRow } from "../types";
import ActorBadge from "./actor-badge";

type AuditDetailsDrawerProps = { row: AuditRow | null; onClose: () => void };

// A stored value → readable text (empty → "—", lists joined, yes / no, ISO times kept short)
function show(value: unknown): string {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (Array.isArray(value)) return value.length ? value.map(show).join(", ") : "—";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value as string | number);
}

export default function AuditDetailsDrawer({ row, onClose }: AuditDetailsDrawerProps) {
    const ref = useRef<HTMLDialogElement>(null);

    // Open / close the native dialog with the selected row
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (row && !dialog.open) dialog.showModal();
        if (!row && dialog.open) dialog.close();
    }, [row]);

    const href = row ? entityHref(row.entityType, row.entityId) : null;
    const changes = row?.changes ? (Object.entries(row.changes) as [string, AuditChange][]) : [];

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && onClose()}
            aria-label="Audit log details"
            className="ms-auto me-0 my-0 h-dvh max-h-dvh w-full max-w-lg overflow-hidden bg-surface p-0 text-ink shadow-drawer backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
        >
            {row && (
                <div className="flex h-full flex-col">
                    {/* ---------- Header ---------- */}
                    <div className="flex items-start gap-3 border-b border-border bg-primary-50/60 px-6 py-4">
                        <div className="min-w-0">
                            <div className="mb-1 flex flex-wrap items-center gap-2">
                                <Badge tone={ACTION_TONE[row.action]}>{ACTION_LABEL[row.action]}</Badge>
                                <span className="text-small text-ink-3">{entityLabel(row.entityType)}</span>
                            </div>
                            <h2 className="text-h3 font-semibold text-primary-700">{row.summary}</h2>
                        </div>
                        <button type="button" onClick={onClose} aria-label="Close" className="ms-auto rounded-control p-1.5 text-ink-2 hover:bg-primary-100">
                            <X className="size-5" />
                        </button>
                    </div>

                    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
                        {/* ---------- Who / when / record ---------- */}
                        <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-3 text-body">
                            <dt className="text-ink-3">When</dt>
                            <dd>
                                <FormattedDate value={row.createdAt} time />
                            </dd>

                            <dt className="text-ink-3">Who</dt>
                            <dd className="flex flex-wrap items-center gap-2">
                                <span className="font-medium">{displayActorName(row.actorName, row.actorType)}</span>
                                <ActorBadge type={row.actorType} />
                            </dd>

                            <dt className="text-ink-3">Record</dt>
                            <dd>
                                {entityLabel(row.entityType)}{" "}
                                {row.entityCode &&
                                    (href ? (
                                        <Link href={href} className="font-mono font-semibold text-primary-600 hover:underline">
                                            {row.entityCode}
                                        </Link>
                                    ) : (
                                        <span className="font-mono font-semibold">{row.entityCode}</span>
                                    ))}
                            </dd>

                            {row.ip && (
                                <>
                                    <dt className="text-ink-3">IP address</dt>
                                    <dd className="font-mono text-small">{row.ip}</dd>
                                </>
                            )}
                        </dl>

                        {/* ---------- Support visit (iProtek staff inside the company) ---------- */}
                        {row.supportSession && (
                            <div className="flex gap-3 rounded-card border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                                <div>
                                    <p className="font-semibold">
                                        iProtek support visit ({row.supportSession.mode === "FULL" ? "full access" : "read-only"}) — done by iProtek staff inside your company
                                    </p>
                                    <p>
                                        Visit started <FormattedDate value={row.supportSession.startedAt} time />
                                        {row.supportSession.reason && <> — reason: “{row.supportSession.reason}”</>}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* ---------- Changes: before → after ---------- */}
                        <section>
                            <h3 className="mb-2 font-semibold text-ink">Changes</h3>
                            {changes.length === 0 ? (
                                <p className="text-small text-ink-3">No field changes recorded for this action.</p>
                            ) : (
                                <div className="overflow-hidden rounded-card border border-border">
                                    <table className="w-full text-small">
                                        <thead>
                                            <tr className="border-b border-border bg-bg/60 text-start text-overline uppercase tracking-wider text-ink-3">
                                                <th className="px-3 py-2 text-start">Field</th>
                                                <th className="px-3 py-2 text-start">Before</th>
                                                <th className="w-6" />
                                                <th className="px-3 py-2 text-start">After</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {changes.map(([field, change]) => (
                                                <tr key={field} className="border-b border-border align-top last:border-0">
                                                    <td className="px-3 py-2 font-medium text-ink-2">{fieldLabel(field)}</td>
                                                    {change === "changed" ? (
                                                        <td colSpan={3} className="px-3 py-2 text-ink-3">
                                                            Changed (too long to show)
                                                        </td>
                                                    ) : (
                                                        <>
                                                            <td className="px-3 py-2 break-words text-danger-ink">{show(change.from)}</td>
                                                            <td className="py-2 text-ink-3">
                                                                <ArrowRight className="size-3.5 rtl:rotate-180" />
                                                            </td>
                                                            <td className="px-3 py-2 break-words text-success-ink">{show(change.to)}</td>
                                                        </>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            <p className="mt-2 text-caption text-ink-3">Passwords and links are never recorded; ID numbers are hidden (•••).</p>
                        </section>
                    </div>
                </div>
            )}
        </dialog>
    );
}
