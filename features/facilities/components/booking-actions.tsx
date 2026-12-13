"use client";
/**
 * File: features/facilities/components/booking-actions.tsx
 * Purpose: Office actions on one booking (facilities.approve): approve / reject a request (before it starts), cancel any
 *          open booking (reason), mark a started confirmed one completed or no-show. Only the moves the flow allows
 *          (status.ts, same table as the API). variant "menu" = the list's ⋯; "buttons" = the booking page header.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Eye, ThumbsDown, ThumbsUp, UserX } from "lucide-react";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { cn } from "@/lib/utils";
import { officeActions } from "../status";
import type { Booking } from "../types";
import BookingStepDialog, { STEP, type BookingStep } from "./booking-step-dialog";

type BookingActionsProps = { booking: Booking; canApprove: boolean; variant: "menu" | "buttons"; summary: string };

export default function BookingActions({ booking, canApprove, variant, summary }: BookingActionsProps) {
    const router = useRouter();
    const [step, setStep] = useState<BookingStep | null>(null);
    // "now" is read when the component renders (the buttons follow the start time; the API checks it again)
    const [now] = useState(() => new Date());
    const can = officeActions(booking, now);

    const steps: { step: BookingStep; icon: typeof ThumbsUp; show: boolean }[] = [
        { step: "approve", icon: ThumbsUp, show: can.approve },
        { step: "reject", icon: ThumbsDown, show: can.reject },
        { step: "complete", icon: CheckCircle2, show: can.outcome },
        { step: "no-show", icon: UserX, show: can.outcome },
        { step: "cancel", icon: Ban, show: can.cancel },
    ];
    const allowed = canApprove ? steps.filter((s) => s.show) : [];

    const dialog = step && (
        <Modal open onClose={() => setStep(null)} className="max-w-lg" title={STEP[step].title} description={`${booking.code} · ${booking.facilityName}`}>
            <BookingStepDialog step={step} bookingId={booking.id} summary={summary} onClose={() => setStep(null)} />
        </Modal>
    );

    if (variant === "menu") {
        return (
            <>
                <RowMenu
                    items={[
                        { label: "Open", icon: Eye, onSelect: () => router.push(`/bookings/${booking.id}`) },
                        ...allowed.map((s) => ({ label: STEP[s.step].label, icon: s.icon, danger: !!STEP[s.step].danger, onSelect: () => setStep(s.step) })),
                    ]}
                />
                {dialog}
            </>
        );
    }

    return (
        <>
            <div className="flex flex-wrap gap-2">
                {allowed.map((s) => {
                    const Icon = s.icon;
                    const main = s.step === "approve" || s.step === "complete";
                    return (
                        <button
                            key={s.step}
                            type="button"
                            onClick={() => setStep(s.step)}
                            className={cn(
                                "inline-flex h-9 items-center gap-2 rounded-control px-4 text-small font-medium",
                                main ? "bg-primary-600 text-white hover:bg-primary-700" : "border border-border bg-surface text-ink-2 hover:bg-bg",
                                STEP[s.step].danger && !main && "text-danger-ink"
                            )}
                        >
                            <Icon className="size-4" />
                            {STEP[s.step].label}
                        </button>
                    );
                })}
            </div>
            {dialog}
        </>
    );
}
