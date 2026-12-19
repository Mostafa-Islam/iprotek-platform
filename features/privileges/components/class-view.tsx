"use client";
/**
 * File: features/privileges/components/class-view.tsx
 * Purpose: One class for the office (Step 44): its facts, its dates with seats, waitlist and clash warnings. A date opens the attendee list:
 *          mark who came, book for a resident, give up a place for them, export Excel; "Cancel this date" tells everybody.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CalendarX, Check, FileSpreadsheet, Loader2, Pencil, Trash2, TriangleAlert, Users, X } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { formatDate, formatMoney } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { bookForResident, cancelBookingForResident, cancelSession, deleteClass, markAttendance, readAttendees } from "../actions";
import { BOOKING_LABEL, BOOKING_TONE, KIND_LABEL, scheduleText } from "../tones";
import type { Attendees, ClassDetail, PrivilegeOptions, Session } from "../types";
import ClashList from "./clash-list";
import ClassForm from "./class-form";
import { ReasonDialog, SECONDARY_BUTTON } from "./parts";

const SMALL = "h-8 px-3 text-small";

export default function ClassView({ item, options, today, now, can }: { item: ClassDetail; options: PrivilegeOptions; today: string; now: number; can: { edit: boolean; delete: boolean; export: boolean } }) {
    const router = useRouter();
    const [editing, setEditing] = useState(false);
    const [removing, setRemoving] = useState(false);
    const [cancelling, setCancelling] = useState<Session | null>(null);
    const [list, setList] = useState<Attendees | null>(null);
    const { pending, error, setError, run } = useAction();
    const coming = item.sessions.filter((s) => Date.parse(s.startsAt) > now);
    const past = item.sessions.filter((s) => Date.parse(s.startsAt) <= now).reverse();

    const open = (id: string) => run(async () => {
        const data = await readAttendees(id);
        return data ? { ok: true as const, data } : { ok: false as const, error: "This date isn't there any more — reload the page" };
    }, setList);

    const row = (s: Session) => (
        <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-control border border-border px-4 py-3">
            <div className="min-w-44 text-small font-medium text-ink">
                <FormattedDate value={s.startsAt} time />
            </div>
            {s.cancelledAt ? (
                <Badge tone="danger">Cancelled: {s.cancelReason}</Badge>
            ) : (
                <>
                    <Badge tone={s.booked >= s.capacity ? "warning" : "primary"}>
                        {s.booked} of {s.capacity} seats
                    </Badge>
                    {s.waiting > 0 && <Badge tone="purple">{s.waiting} waiting</Badge>}
                    {Date.parse(s.startsAt) <= now && <Badge tone="success">{s.attended} came</Badge>}
                </>
            )}
            <span className="ms-auto flex gap-2">
                <button type="button" onClick={() => open(s.id)} className={cn(SECONDARY_BUTTON, SMALL)}>
                    <Users className="size-4" /> Attendees
                </button>
                {can.edit && item.canEdit && !s.cancelledAt && Date.parse(s.startsAt) > now && (
                    <button type="button" onClick={() => setCancelling(s)} className={cn(SECONDARY_BUTTON, SMALL, "text-danger")}>
                        <CalendarX className="size-4" /> Cancel
                    </button>
                )}
            </span>
            {s.clashes.length > 0 && (
                <div className="w-full rounded-control border border-warning-line bg-warning-soft p-3 text-caption text-warning-ink">
                    <p className="flex items-center gap-1 font-semibold">
                        <TriangleAlert className="size-3.5" /> The area is also booked at this time
                    </p>
                    <ClashList clashes={s.clashes} />
                </div>
            )}
        </li>
    );

    return (
        <div className="space-y-6">
            {/* ---------- Facts ---------- */}
            <SectionCard icon={CalendarDays} title={item.title} description={`${item.code} · ${KIND_LABEL[item.kind]}`}>
                <InfoGrid>
                    <InfoItem label="When" value={`${scheduleText(item)} · ${formatDate(item.startsOn)}${item.repeat === "WEEKLY" ? ` – ${formatDate(item.endsOn)}` : ""}`} />
                    <InfoItem label="Place" value={item.placeText} />
                    <InfoItem label="For" value={`${item.buildingName ?? "Every building"} · ${item.tiers.map((t) => t.name).join(", ") || "every resident"}`} />
                    <InfoItem label="Instructor" value={item.instructor ?? undefined} />
                    <InfoItem label="Price" value={item.price === null ? "Free" : formatMoney(item.price)} />
                    <InfoItem label="Book and cancel" value={item.cutoffHours ? `Until ${item.cutoffHours} h before` : "Until the start"} />
                    <InfoItem label="Arabic title" value={item.titleAr ? <span dir="rtl">{item.titleAr}</span> : undefined} />
                    <InfoItem label="Status" value={<Badge tone={item.status === "ACTIVE" ? "success" : "neutral"}>{item.status === "ACTIVE" ? "Active" : "Inactive"}</Badge>} />
                </InfoGrid>
                {item.description && <p className="mt-4 text-small whitespace-pre-line text-ink-2">{item.description}</p>}
                <div className="mt-5 flex flex-wrap gap-2">
                    {can.edit && item.canEdit && (
                        <button type="button" onClick={() => setEditing(true)} className={cn(SECONDARY_BUTTON, SMALL)}>
                            <Pencil className="size-4" /> Edit
                        </button>
                    )}
                    {can.delete && item.canEdit && (
                        <button type="button" onClick={() => (setError(null), setRemoving(true))} className={cn(SECONDARY_BUTTON, SMALL, "text-danger")}>
                            <Trash2 className="size-4" /> Delete
                        </button>
                    )}
                </div>
            </SectionCard>

            {/* ---------- Dates ---------- */}
            <SectionCard icon={Users} title="Coming dates" description={`${coming.length} date(s)`}>
                {error && !removing && <p className="mb-3 text-small text-danger">{error}</p>}
                {coming.length ? <ul className="space-y-2">{coming.map(row)}</ul> : <p className="text-small text-ink-3">No coming dates.</p>}
            </SectionCard>
            {past.length > 0 && (
                <SectionCard icon={CalendarDays} title="Past dates" description="The last 60 days — mark who came">
                    <ul className="space-y-2">{past.map(row)}</ul>
                </SectionCard>
            )}

            {/* ---------- Dialogs ---------- */}
            <Modal open={editing} onClose={() => setEditing(false)} icon={CalendarDays} title="Edit Class" description="Days and times can only change while nobody has a seat on a coming date" className="max-w-3xl">
                <ClassForm item={item} options={options} today={today} onClose={() => setEditing(false)} />
            </Modal>
            {cancelling && <ReasonDialog icon={CalendarX} title="Cancel this date?" text={`${cancelling.booked + cancelling.waiting} resident(s) with a place are told at once, with your reason.`} label="Cancel Date" minLength={5} onSubmit={(reason) => cancelSession(cancelling.id, reason)} onClose={() => setCancelling(null)} />}
            <ConfirmDialog open={removing} title={`Delete ${item.title}?`} message="Only a class nobody ever booked can be deleted — otherwise make it inactive." confirmLabel="Delete" pending={pending} error={error} onClose={() => setRemoving(false)} onConfirm={() => run(() => deleteClass(item.id), () => router.push("/classes"))} />
            <Modal open={list !== null} onClose={() => setList(null)} icon={Users} title="Attendees" className="max-w-3xl">
                {list && <AttendeeList list={list} now={now} options={options} canEdit={can.edit && list.session.canEdit} canExport={can.export} reload={() => open(list.session.id)} />}
            </Modal>
        </div>
    );
}

function AttendeeList({ list, now, options, canEdit, canExport, reload }: { list: Attendees; now: number; options: PrivilegeOptions; canEdit: boolean; canExport: boolean; reload: () => void }) {
    const [residentId, setResidentId] = useState("");
    const { pending, error, run } = useAction();
    const { session: s, rows } = list;
    const started = Date.parse(s.startsAt) <= now;
    const act = (action: Parameters<typeof run>[0]) => run(action, reload);

    return (
        <div className="max-h-[70vh] space-y-4 overflow-y-auto p-6">
            <div className="flex flex-wrap items-center gap-3">
                <p className="text-small text-ink-2">
                    <FormattedDate value={s.startsAt} time /> · {rows.filter((r) => r.status === "BOOKED").length} of {s.capacity} seats
                </p>
                {pending && <Loader2 className="size-4 animate-spin text-ink-3" />}
                {canExport && (
                    <a href={`/api/classes/${s.id}/attendees`} className={cn(SECONDARY_BUTTON, SMALL, "ms-auto")}>
                        <FileSpreadsheet className="size-4" /> Excel
                    </a>
                )}
            </div>
            {error && (
                <p role="alert" className="text-small text-danger">
                    {error}
                </p>
            )}
            {rows.length === 0 && <p className="text-small text-ink-3">Nobody booked yet.</p>}
            <ul className="divide-y divide-border">
                {rows.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                        <div>
                            <p className="font-medium text-ink">{r.residentName}</p>
                            <p className="text-caption text-ink-3">
                                {r.unitNumber} · {r.buildingName}
                            </p>
                        </div>
                        <Badge tone={BOOKING_TONE[r.status]}>{BOOKING_LABEL[r.status]}</Badge>
                        {canEdit && r.status === "BOOKED" && started && (
                            <span className="ms-auto flex gap-1">
                                {/* Pressing the chosen one again takes the mark away */}
                                <button type="button" aria-pressed={r.attended === true} disabled={pending} onClick={() => act(() => markAttendance(r.id, r.attended === true ? null : true))} className={cn(SECONDARY_BUTTON, SMALL, r.attended === true && "border-success-line bg-success-soft text-success-ink")}>
                                    <Check className="size-4" /> Came
                                </button>
                                <button type="button" aria-pressed={r.attended === false} disabled={pending} onClick={() => act(() => markAttendance(r.id, r.attended === false ? null : false))} className={cn(SECONDARY_BUTTON, SMALL, r.attended === false && "border-danger-line bg-danger-soft text-danger-ink")}>
                                    <X className="size-4" /> Didn&apos;t come
                                </button>
                            </span>
                        )}
                        {canEdit && r.status !== "CANCELLED" && !started && (
                            <button type="button" disabled={pending} onClick={() => act(() => cancelBookingForResident(r.id))} className={cn(SECONDARY_BUTTON, SMALL, "ms-auto")}>
                                Give up the place
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            {/* Office books for a resident */}
            {canEdit && !started && !s.cancelledAt && (
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    <select aria-label="Resident" value={residentId} onChange={(e) => setResidentId(e.target.value)} className={cn(inputClass, "h-10 flex-1")}>
                        <option value="">Book for a resident…</option>
                        {options.residents.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.unitNumber} — {r.name}
                            </option>
                        ))}
                    </select>
                    <button type="button" disabled={!residentId || pending} onClick={() => act(() => bookForResident(s.id, residentId))} className={SECONDARY_BUTTON}>
                        Book
                    </button>
                </div>
            )}
        </div>
    );
}
