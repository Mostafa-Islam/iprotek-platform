"use client";
/**
 * File: features/platform/components/support-log.tsx
 * Purpose: "Support access" tab: the company's last 20 support visits (who, mode, reason, start / end, number of
 *          requests); open a visit to see each request (method, path, status, time). No request bodies are kept.
 */
import { useState } from "react";
import { ChevronDown, History } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { cn } from "@/lib/utils";
import { VISIT_MODE_LABEL, VISIT_MODE_TONE } from "../tones";
import type { SupportVisit } from "../types";

// Visit state: still open, ended (Exit) or expired (1 hour)
function visitState(v: SupportVisit) {
    if (v.endedAt) return { label: "Ended", tone: "neutral" as const };
    if (new Date(v.expiresAt).getTime() < Date.now()) return { label: "Expired", tone: "neutral" as const };
    return { label: "Open", tone: "success" as const };
}

export default function SupportLog({ visits }: { visits: SupportVisit[] }) {
    const [open, setOpen] = useState<string | null>(null);

    if (visits.length === 0) return <EmptyState icon={History} title="No support visits yet" description="Visits made with “Enter company” appear here, with every request." />;

    return (
        <ul className="space-y-3">
            {visits.map((v) => {
                const state = visitState(v);
                const expanded = open === v.id;
                return (
                    <li key={v.id} className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
                        {/* ---------- Visit summary ---------- */}
                        <button type="button" onClick={() => setOpen(expanded ? null : v.id)} aria-expanded={expanded} className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-start hover:bg-bg">
                            <div className="min-w-0 flex-1">
                                <p className="font-semibold text-ink">
                                    {v.userName} · <FormattedDate value={v.startedAt} time />
                                </p>
                                <p className="truncate text-caption text-ink-3">{v.reason ? `Reason: ${v.reason}` : "No reason given"}</p>
                            </div>
                            <Badge tone={VISIT_MODE_TONE[v.mode]}>{VISIT_MODE_LABEL[v.mode]}</Badge>
                            <Badge tone={state.tone} dot>
                                {state.label}
                            </Badge>
                            <span className="text-small text-ink-2">{v.actionCount} request(s)</span>
                            <ChevronDown className={cn("size-4 text-ink-3 transition-transform", expanded && "rotate-180")} />
                        </button>

                        {/* ---------- Requests ---------- */}
                        {expanded && (
                            <div className="border-t border-border">
                                {v.actions.length === 0 ? (
                                    <p className="px-5 py-4 text-small text-ink-3">No requests.</p>
                                ) : (
                                    <table className="w-full text-small">
                                        <tbody className="divide-y divide-border">
                                            {v.actions.map((a) => (
                                                <tr key={a.id}>
                                                    <td className="w-44 px-5 py-2 text-ink-3">
                                                        <FormattedDate value={a.at} time />
                                                    </td>
                                                    <td className="w-20 px-2 py-2 font-mono font-semibold text-ink">{a.method}</td>
                                                    <td dir="ltr" className="px-2 py-2 text-start font-mono text-ink-2">{a.path}</td>
                                                    <td className="w-20 px-5 py-2 text-end">
                                                        <Badge tone={a.statusCode < 300 ? "success" : a.statusCode < 500 ? "warning" : "danger"}>{a.statusCode}</Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                                {v.actionCount > v.actions.length && <p className="px-5 py-2 text-caption text-ink-3">Showing the last {v.actions.length} of {v.actionCount} requests.</p>}
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
