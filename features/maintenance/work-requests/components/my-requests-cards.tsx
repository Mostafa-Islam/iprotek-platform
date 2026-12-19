/**
 * File: features/maintenance/work-requests/components/my-requests-cards.tsx
 * Purpose: A resident's own requests as cards (Step 44, server component): made for a phone, instead of the office's table. Open ones first.
 */
import Link from "next/link";
import { ChevronRight, ClipboardList } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { WR_STATUS_LABEL, WR_STATUS_TONE } from "../tones";
import type { WorkRequest } from "../types";

const isOpen = (r: WorkRequest) => ["SUBMITTED", "APPROVED", "CONVERTED"].includes(r.status) && !["COMPLETED", "CLOSED", "CANCELLED"].includes(r.workOrder?.status ?? "") && r.defect?.status !== "CLOSED";

export default function MyRequestsCards({ requests }: { requests: WorkRequest[] }) {
    if (requests.length === 0) return <EmptyState icon={ClipboardList} title="No requests found" description="Send a new request when something needs fixing." />;
    const sorted = [...requests].sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || b.createdAt.localeCompare(a.createdAt));
    return (
        <ul className="grid gap-3 md:grid-cols-2">
            {sorted.map((r) => {
                const done = r.status === "CONVERTED" && !isOpen(r);
                return (
                    <li key={r.id} className="min-w-0">
                        <Link href={`/work-requests/${r.id}`} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-card hover:shadow-pop">
                            <span className="min-w-0 flex-1 space-y-1">
                                <span dir="auto" className="block truncate font-semibold text-ink">{r.title}</span>
                                <span className="block text-caption text-ink-3">
                                    <bdi className="font-mono">{r.requestNumber}</bdi> · <FormattedDate value={r.createdAt} />
                                </span>
                                <span className="flex flex-wrap gap-2 pt-1">
                                    <Badge tone={done ? "success" : WR_STATUS_TONE[r.status]} dot>
                                        {done ? "Done" : WR_STATUS_LABEL[r.status]}
                                    </Badge>
                                    {r.kind === "ENQUIRY" && <Badge>Question</Badge>}
                                </span>
                            </span>
                            <ChevronRight className="size-5 shrink-0 text-ink-3 rtl:rotate-180" />
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
