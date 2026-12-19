"use client";
/**
 * File: features/services/components/my-requests-list.tsx
 * Purpose: The resident's service requests (Step 43): open ones first (soonest first), then the finished ones, with the status, who comes,
 *          the price, the office's reason and "Cancel" before the service's cut-off. No office notes (the API never sends them).
 */
import { useState } from "react";
import { Ban } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { useTimeZone } from "@/lib/time-zone";
import { useAction } from "@/lib/use-action";
import { cancelMyRequest } from "../actions";
import { CATEGORY_ICON, priceText, REQUEST_STATUS_LABEL, REQUEST_STATUS_TONE, visitText } from "../tones";
import type { MyRequest } from "../types";
import { Tx } from "@/i18n/tx";

const FINAL = ["DONE", "REJECTED", "CANCELLED"];

export default function MyRequestsList({ requests }: { requests: MyRequest[] }) {
    const tz = useTimeZone();
    const [cancelling, setCancelling] = useState<MyRequest | null>(null);
    const { pending, error, setError, run } = useAction();
    const open = requests.filter((r) => !FINAL.includes(r.status)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const past = requests.filter((r) => FINAL.includes(r.status));

    const card = (r: MyRequest) => {
        const Icon = CATEGORY_ICON[r.category];
        return (
            <li key={r.id} className="rounded-card border border-border bg-surface p-5 shadow-card">
                <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="grid size-10 place-items-center rounded-control bg-primary-50 text-primary-600">
                            <Icon className="size-5" aria-hidden />
                        </span>
                        <div>
                            <p className="font-semibold text-ink">{r.serviceName}</p>
                            <p className="font-mono text-caption text-ink-3">{r.code}</p>
                        </div>
                    </div>
                    <Badge tone={REQUEST_STATUS_TONE[r.status]} dot>
                        {REQUEST_STATUS_LABEL[r.status]}
                    </Badge>
                </div>
                <p className="font-medium text-ink"><Tx>{visitText(r.startsAt, r.endsAt, tz)}</Tx></p>
                <p className="mt-1 text-small text-ink-2"><Tx>{[priceText(r.price), r.carPlate && `\u2066${r.carPlate}\u2069 · ${r.parkingSpot}`, r.assigneeName].filter(Boolean).join(" · ")}</Tx></p>
                {r.reason && <p className="mt-2 text-caption text-ink-3"><Tx>Reason: {r.reason}</Tx></p>}
                {r.doneNotes && <p dir="auto" className="mt-2 text-caption text-ink-3">{r.doneNotes}</p>}
                {r.canCancel ? (
                    <button type="button" onClick={() => (setError(null), setCancelling(r))} className="mt-4 inline-flex h-9 items-center gap-2 rounded-control border border-border px-4 text-small font-medium text-danger-ink hover:bg-danger-soft">
                        <Ban className="size-4" /> <Tx>Cancel</Tx>
                    </button>
                ) : (
                    !FINAL.includes(r.status) && r.status !== "IN_PROGRESS" && <p className="mt-3 text-caption text-ink-3"><Tx>Too late to cancel here (up to {r.cancelCutoffHours} hour(s) before) — call the office.</Tx></p>
                )}
            </li>
        );
    };

    return (
        <>
            <section className="space-y-3">
                <h2 className="text-h3 font-semibold text-ink"><Tx>Coming up ({open.length})</Tx></h2>
                {open.length === 0 ? <p className="text-small text-ink-3"><Tx>Nothing ordered.</Tx></p> : <ul className="grid gap-4 md:grid-cols-2">{open.map(card)}</ul>}
            </section>
            {past.length > 0 && (
                <section className="mt-8 space-y-3">
                    <h2 className="text-h3 font-semibold text-ink"><Tx>Finished and cancelled</Tx></h2>
                    <ul className="grid gap-4 md:grid-cols-2">{past.map(card)}</ul>
                </section>
            )}
            <ConfirmDialog
                open={!!cancelling}
                title="Cancel service"
                message={cancelling && `Cancel ${cancelling.serviceName}, ${visitText(cancelling.startsAt, cancelling.endsAt, tz)}?`}
                confirmLabel="Cancel service"
                pending={pending}
                error={error}
                onConfirm={() => cancelling && run(() => cancelMyRequest(cancelling.id), () => setCancelling(null))}
                onClose={() => setCancelling(null)}
            />
        </>
    );
}
