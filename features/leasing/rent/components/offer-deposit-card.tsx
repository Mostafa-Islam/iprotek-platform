"use client";
/**
 * File: features/leasing/rent/components/offer-deposit-card.tsx
 * Purpose: Booking deposit of an offer (Step 39, rent.view): receive it on an ACCEPTED offer (rent.create), its ledger; a
 *          contract made from the offer takes it over as the security deposit (link on the offer page). Offer withdrawn →
 *          "Refund" or "Forfeit" (rent.approve, reason).
 */
import { useState } from "react";
import { Plus } from "lucide-react";
import Badge from "@/components/ui/badge";
import { formatMoney } from "@/lib/format";
import { REASON_MIN } from "../../schema";
import { forfeitBookingDeposit, refundBookingDeposit } from "../actions";
import { depositBadge } from "../tones";
import type { OfferDeposit, RentCan } from "../types";
import DepositLedger, { depositFields, receiveDepositStep } from "./deposit-ledger";
import StepDialog, { SMALL_BUTTON, SMALL_MAIN_BUTTON, type Step } from "./step-dialog";

type OfferDepositCardProps = { offerId: string; offerCode: string; prospectName: string; money: OfferDeposit; today: string; can: RentCan };

export default function OfferDepositCard({ offerId, offerCode, prospectName, money, today, can }: OfferDepositCardProps) {
    const [step, setStep] = useState<Step | null>(null);
    const d = money.deposit;
    const badge = d && depositBadge(d);
    const reason: Step["fields"][number] = { name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN };

    return (
        <div className="space-y-4">
            {d && badge ? (
                <div className="flex items-start justify-between gap-3">
                    <p className="text-h3 font-semibold text-ink">{formatMoney(d.heldAmount)}</p>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                </div>
            ) : (
                <p className="text-small text-ink-2">No booking deposit yet. It becomes the security deposit when the contract is made.</p>
            )}
            <div className="flex flex-wrap gap-2">
                {can.create && money.canReceive && (
                    <button type="button" onClick={() => setStep(receiveDepositStep({ offerId }, "Receive booking deposit", `${offerCode} · ${prospectName}`, today))} className={SMALL_BUTTON}>
                        <Plus className="size-4" />
                        Receive deposit
                    </button>
                )}
                {d && can.approve && d.state === "to-refund" && (
                    <>
                        <button
                            type="button"
                            onClick={() =>
                                setStep({
                                    title: "Refund booking deposit",
                                    summary: `${offerCode} · ${formatMoney(d.heldAmount)}`,
                                    fields: [...depositFields("on", "Refunded on", today), reason],
                                    confirmLabel: "Mark refunded",
                                    run: (v) => refundBookingDeposit(d.id, { refundedOn: v.on, method: v.method, reference: v.reference || null, reason: v.reason }),
                                })
                            }
                            className={SMALL_MAIN_BUTTON}
                        >
                            Refund
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setStep({
                                    title: "Forfeit booking deposit",
                                    summary: `${offerCode} · ${formatMoney(d.heldAmount)}`,
                                    text: "The prospect doesn't get it back.",
                                    fields: [reason],
                                    confirmLabel: "Forfeit",
                                    danger: true,
                                    run: (v) => forfeitBookingDeposit(d.id, v.reason),
                                })
                            }
                            className={SMALL_BUTTON}
                        >
                            Forfeit
                        </button>
                    </>
                )}
            </div>
            {d && <DepositLedger deposit={d} canVoid={can.approve && d.state !== "closed"} onStep={setStep} />}
            <StepDialog step={step} onClose={() => setStep(null)} />
        </div>
    );
}
