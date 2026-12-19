"use client";
/**
 * File: features/communication/components/my-event-card.tsx
 * Purpose: One event for a resident (Step 42; Welcome home and My Events): image, when, where, text, and the answer — going with guests
 *          (within the places left) or not going — until the last day. A cancelled event says so, with the reason.
 */
import { useState } from "react";
import { CalendarDays, Check, Loader2, MapPin, X } from "lucide-react";
import Badge from "@/components/ui/badge";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { cn } from "@/lib/utils";
import { answerEvent } from "../actions";
import { myImageUrl } from "../paths";
import { MAX_GUESTS, type MyEvent, type RsvpAnswer } from "../types";
import { useAction } from "../use-action";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "./parts";
import RichText from "./rich-text";
import { Tx } from "@/i18n/tx";

export default function MyEventCard({ event: e, canAnswer }: { event: MyEvent; canAnswer: boolean }) {
    const cancelled = e.status === "CANCELLED";
    return (
        <article className={cn("flex flex-col overflow-hidden rounded-card border bg-surface shadow-card", cancelled ? "border-danger-line" : "border-border")}>
            {e.hasImage && (
                // eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly)
                <img src={myImageUrl("events", e.id)} alt="" loading="lazy" className={cn("h-40 w-full object-cover", cancelled && "opacity-50 grayscale")} />
            )}
            <div className="flex flex-1 flex-col gap-3 p-5">
                {/* ---------- Title, when, where ---------- */}
                <div className="flex items-start justify-between gap-3">
                    <h3 dir="auto" className={cn("text-h3 font-semibold text-ink", cancelled && "line-through")}>
                        {e.title}
                    </h3>
                    {cancelled && (
                        <Badge tone="danger" dot>
                            Cancelled
                        </Badge>
                    )}
                </div>
                <div className="space-y-1 text-small text-ink-2">
                    <p className="flex items-center gap-2">
                        <CalendarDays className="size-4 shrink-0 text-primary-600" />
                        <span>
                            <FormattedDate value={e.startsAt} time /> – <FormattedDate value={e.endsAt} time />
                        </span>
                    </p>
                    <p className="flex items-center gap-2">
                        <MapPin className="size-4 shrink-0 text-primary-600" /> <span dir="auto">{e.placeText}</span>
                    </p>
                </div>
                {cancelled && e.cancelReason && (
                    <p dir="auto" className="rounded-control border border-danger-line bg-danger-soft px-3 py-2 text-small text-danger-ink">
                        {e.cancelReason}
                    </p>
                )}
                <RichText text={e.description} className="text-small" />

                {/* ---------- Answer ---------- */}
                {e.rsvpEnabled && !cancelled && <Answer event={e} canAnswer={canAnswer} />}
            </div>
        </article>
    );
}

function Answer({ event: e, canAnswer }: { event: MyEvent; canAnswer: boolean }) {
    const { pending, error, run } = useAction();
    const [guests, setGuests] = useState(e.myAnswer?.guests ?? 0);
    const mine = e.myAnswer;
    const answer = (a: RsvpAnswer) => run(() => answerEvent(e.id, a, a === "GOING" ? guests : 0));

    // placesLeft counts me too: 4 left = me + 3 guests
    const maxGuests = e.placesLeft === null ? MAX_GUESTS : Math.min(MAX_GUESTS, e.placesLeft - 1);
    const full = e.placesLeft === 0;
    const open = canAnswer && !e.closedReason;
    const myText = !mine ? "You haven't answered yet" : mine.answer === "GOING" ? `You are going${mine.guests ? ` with ${mine.guests} guest(s)` : ""}` : "You are not going";

    return (
        <div className="mt-auto space-y-3 border-t border-border pt-4 text-small">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={cn("font-medium", mine?.answer === "GOING" ? "text-success-ink" : "text-ink")}><Tx>{myText}</Tx></p>
                {open && e.placesLeft !== null && <Badge tone={full ? "danger" : "neutral"}>{full ? "Full" : `${e.placesLeft} places left`}</Badge>}
            </div>
            {open ? (
                <div className="flex flex-wrap items-center gap-2">
                    {!full && (
                        <>
                            <label className="flex items-center gap-2 text-ink-2">
                                <Tx>Guests</Tx>
                                <select value={guests} onChange={(ev) => setGuests(Number(ev.target.value))} className={cn(inputClass, "h-10 w-20")}>
                                    {/* The earlier number stays in the list even when fewer places are left now */}
                                    {Array.from({ length: Math.max(maxGuests, guests) + 1 }, (_, i) => (
                                        <option key={i} value={i}>
                                            {i}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button type="button" onClick={() => answer("GOING")} disabled={pending || (mine?.answer === "GOING" && mine.guests === guests)} className={PRIMARY_BUTTON}>
                                {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                                <Tx>{mine?.answer === "GOING" ? "Update" : "Going"}</Tx>
                            </button>
                        </>
                    )}
                    <button type="button" onClick={() => answer("NOT_GOING")} disabled={pending || mine?.answer === "NOT_GOING"} className={SECONDARY_BUTTON}>
                        <X className="size-4" /> <Tx>Not going</Tx>
                    </button>
                </div>
            ) : (
                e.closedReason && <p className="text-ink-3"><Tx>{e.closedReason}</Tx></p>
            )}
            {open && e.rsvpDeadline && (
                <p className="text-caption text-ink-3">
                    <Tx>Answer before</Tx> <FormattedDate value={e.rsvpDeadline} time />
                </p>
            )}
            {error && (
                <p role="alert" className="font-medium text-danger">
                    <Tx>{error}</Tx>
                </p>
            )}
        </div>
    );
}
