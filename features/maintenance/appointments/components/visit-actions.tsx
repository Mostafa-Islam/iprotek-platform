"use client";
/**
 * File: features/maintenance/appointments/components/visit-actions.tsx
 * Purpose: The office's actions on ONE open visit, shown by its status (same flow table as the API):
 *          Book a time (to book) / Move (proposed, confirmed) · Confirm by phone (proposed) · Done · No access (with a
 *          time) · Edit contact / notes · Cancel. variant "buttons" = the work-order card, "menu" = the ⋯ menu of the
 *          Appointments list. Only rendered for users with work-orders.edit (the API is the real lock).
 */
import { useState } from "react";
import { CalendarClock, CalendarPlus, CircleCheck, DoorClosed, PencilLine, PhoneCall, XCircle, type LucideIcon } from "lucide-react";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { cn } from "@/lib/utils";
import { canMoveAppointment } from "../status";
import type { Appointment, VisitContact } from "../types";
import VisitDetailsDialog from "./visit-details-dialog";
import VisitFormDialog from "./visit-form-dialog";
import VisitReasonDialog, { type ReasonKind } from "./visit-reason-dialog";

type Dialog = "schedule" | "details" | ReasonKind;

type VisitActionsProps = {
    appointment: Appointment;
    contacts?: VisitContact[]; // "Edit contact" needs the unit's current residents (work-order card only)
    variant: "buttons" | "menu";
};

export default function VisitActions({ appointment: a, contacts, variant }: VisitActionsProps) {
    const [dialog, setDialog] = useState<Dialog | null>(null);
    const hasTime = !!a.startsAt;

    // What this visit allows now (same moves as the API)
    const items: { key: Dialog; label: string; icon: LucideIcon; show: boolean; main?: boolean; danger?: boolean }[] = [
        { key: "schedule", label: hasTime ? "Move visit" : "Book a time", icon: hasTime ? CalendarClock : CalendarPlus, show: canMoveAppointment(a.status, "PROPOSED"), main: !hasTime },
        { key: "confirm", label: "Confirm by phone", icon: PhoneCall, show: a.status === "PROPOSED", main: true },
        { key: "done", label: "Mark done", icon: CircleCheck, show: canMoveAppointment(a.status, "DONE") },
        { key: "no-access", label: "No access", icon: DoorClosed, show: canMoveAppointment(a.status, "NO_ACCESS") },
        { key: "details", label: "Edit contact / notes", icon: PencilLine, show: !!contacts && canMoveAppointment(a.status, "CANCELLED") },
        { key: "cancel", label: "Cancel visit", icon: XCircle, show: canMoveAppointment(a.status, "CANCELLED"), danger: true },
    ];
    const visible = items.filter((i) => i.show);
    if (visible.length === 0) return null;

    const title = dialog === "schedule" ? (hasTime ? "Move visit" : "Book a time") : (visible.find((i) => i.key === dialog)?.label ?? "");
    const icon = visible.find((i) => i.key === dialog)?.icon ?? CalendarPlus;

    return (
        <>
            {variant === "menu" ? (
                <RowMenu items={visible.map((i) => ({ label: i.label, icon: i.icon, danger: i.danger, onSelect: () => setDialog(i.key) }))} />
            ) : (
                <div className="flex flex-wrap gap-2">
                    {visible.map((i) => (
                        <button
                            key={i.key}
                            type="button"
                            onClick={() => setDialog(i.key)}
                            className={cn(
                                "inline-flex h-9 items-center gap-2 rounded-control px-3 text-small font-medium",
                                i.main && "bg-primary-600 text-white hover:bg-primary-700",
                                i.danger && "border border-danger-line bg-surface text-danger-ink hover:bg-danger-soft",
                                !i.main && !i.danger && "border border-border bg-surface text-ink-2 hover:bg-bg"
                            )}
                        >
                            <i.icon className="size-4" />
                            {i.label}
                        </button>
                    ))}
                </div>
            )}

            {/* Dialog of the chosen action — mounts only while open */}
            <Modal open={!!dialog} onClose={() => setDialog(null)} className="max-w-xl" icon={icon} title={title} description={`${a.woNumber} · ${a.unitNumber}${a.contactName ? ` · ${a.contactName}` : ""}`}>
                {dialog === "schedule" && <VisitFormDialog mode="schedule" appointment={a} onClose={() => setDialog(null)} />}
                {dialog === "details" && contacts && <VisitDetailsDialog appointment={a} contacts={contacts} onClose={() => setDialog(null)} />}
                {(dialog === "confirm" || dialog === "done" || dialog === "no-access" || dialog === "cancel") && <VisitReasonDialog kind={dialog} appointment={a} onClose={() => setDialog(null)} />}
            </Modal>
        </>
    );
}
