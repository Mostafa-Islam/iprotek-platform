/**
 * File: features/leasing/components/leasing-timeline.tsx
 * Purpose: The timeline of an enquiry / offer / contract (LeasingEvent rows from the API, newest first): what happened,
 *          who, when (company time zone).
 */
import { ArrowRightLeft, Banknote, CalendarCheck, FileText, Handshake, MessageSquare, Pencil, PlusCircle, type LucideIcon } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import type { LeasingEvent, LeasingEventType } from "../types";

const ICON: Record<LeasingEventType, LucideIcon> = {
    CREATED: PlusCircle,
    UPDATED: Pencil,
    STATUS_CHANGED: ArrowRightLeft,
    VIEWING: CalendarCheck,
    DOCUMENT: FileText,
    NOTE: MessageSquare,
    RENT: Banknote, // Step 39
    OWNER_BILLING: Handshake, // Step 40: owner invoices, commissions
};

export default function LeasingTimeline({ events }: { events: LeasingEvent[] }) {
    if (!events.length) return <EmptyState icon={MessageSquare} title="Nothing yet" description="Every step is written here." />;
    return (
        <ol className="space-y-4">
            {events.map((e) => {
                const Icon = ICON[e.type];
                return (
                    <li key={e.id} className="flex gap-3">
                        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600">
                            <Icon className="size-4" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-small text-ink">{e.message}</p>
                            <p className="text-caption text-ink-3">
                                {e.actorName} · <FormattedDate value={e.at} time />
                            </p>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
