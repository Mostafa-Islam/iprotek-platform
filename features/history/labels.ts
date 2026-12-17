/**
 * File: features/history/labels.ts
 * Purpose: Labels, icons and colours of the history timeline (client-safe, CORE). Colours mean the same as on the
 *          dashboard activity: created = success, status = warning, deleted / disposed = danger, moves = indigo.
 *          The status labels are a small copy (core never imports module code): work-order and request statuses
 *          are plain strings here; an unknown one is shown as it is. Step 36: DLP defects (type "defect", their own statuses).
 *          Step 37: facility bookings (type "booking", module "facilities": REQUESTED / CONFIRMED / NO_SHOW + shared ones).
 *          Step 38: leases / contracts (type "lease", module "leasing": the contract's DRAFT / SIGNED / ACTIVE / RENEWED /
 *          TERMINATED / EXPIRED + the shared CANCELLED).
 */
import {
    ArrowRightLeft,
    Boxes,
    Bug,
    CalendarCheck,
    CalendarRange,
    ClipboardCheck,
    ClipboardList,
    ConciergeBell,
    DoorClosed,
    DoorOpen,
    FileSignature,
    LogIn,
    LogOut,
    Package,
    Pencil,
    Plus,
    Trash2,
    Wrench,
    type LucideIcon,
} from "lucide-react";
import type { BadgeTone } from "@/components/ui/badge";
import type { HistoryEvent, HistoryEventType } from "./types";

// ---------- Types ----------

export const HISTORY_TYPE_LABEL: Record<HistoryEventType, string> = {
    "work-order": "Work orders",
    ppm: "PPM",
    "work-request": "Work requests",
    appointment: "Tenant visits",
    defect: "Defects (DLP)",
    booking: "Facility bookings",
    lease: "Leases & contracts",
    service: "Service requests",
    inspection: "Move-in / move-out forms",
    asset: "Assets",
    parts: "Parts used",
    resident: "Residents",
    change: "Record changes",
};

export const HISTORY_TYPE_OPTIONS = (Object.keys(HISTORY_TYPE_LABEL) as HistoryEventType[]).map((value) => ({ value, label: HISTORY_TYPE_LABEL[value] }));

// Icon + soft circle colour of one event (by type, some kinds have their own)
const TYPE_STYLE: Record<HistoryEventType, { icon: LucideIcon; tone: string }> = {
    "work-order": { icon: Wrench, tone: "bg-primary-50 text-primary-600" },
    ppm: { icon: CalendarCheck, tone: "bg-teal-soft text-teal" },
    "work-request": { icon: ClipboardList, tone: "bg-purple-soft text-purple" },
    appointment: { icon: DoorOpen, tone: "bg-indigo-soft text-indigo" },
    defect: { icon: Bug, tone: "bg-warning-soft text-warning" },
    booking: { icon: CalendarRange, tone: "bg-teal-soft text-teal" },
    lease: { icon: FileSignature, tone: "bg-purple-soft text-purple" },
    service: { icon: ConciergeBell, tone: "bg-teal-soft text-teal" },
    inspection: { icon: ClipboardCheck, tone: "bg-indigo-soft text-indigo" },
    asset: { icon: Boxes, tone: "bg-indigo-soft text-indigo" },
    parts: { icon: Package, tone: "bg-teal-soft text-teal" },
    resident: { icon: LogIn, tone: "bg-success-soft text-success" },
    change: { icon: Pencil, tone: "bg-primary-50 text-primary-600" },
};

const KIND_STYLE: Record<string, { icon: LucideIcon; tone: string }> = {
    "moved-in": { icon: LogIn, tone: "bg-success-soft text-success" },
    "moved-out": { icon: LogOut, tone: "bg-warning-soft text-warning" },
    moved: { icon: ArrowRightLeft, tone: "bg-indigo-soft text-indigo" },
    status: { icon: ArrowRightLeft, tone: "bg-warning-soft text-warning" },
    status_change: { icon: ArrowRightLeft, tone: "bg-warning-soft text-warning" },
    disposed: { icon: Trash2, tone: "bg-danger-soft text-danger" },
    deleted: { icon: Trash2, tone: "bg-danger-soft text-danger" },
    delete: { icon: Trash2, tone: "bg-danger-soft text-danger" },
    create: { icon: Plus, tone: "bg-success-soft text-success" },
    // Tenant visits (Step 35): no access = danger, confirmed / done = success
    "no-access": { icon: DoorClosed, tone: "bg-danger-soft text-danger" },
    confirmed: { icon: DoorOpen, tone: "bg-success-soft text-success" },
    done: { icon: DoorOpen, tone: "bg-success-soft text-success" },
    "change-requested": { icon: ArrowRightLeft, tone: "bg-warning-soft text-warning" },
    rescheduled: { icon: ArrowRightLeft, tone: "bg-indigo-soft text-indigo" },
};

export function eventStyle(e: Pick<HistoryEvent, "type" | "kind">) {
    // Work orders keep their type icon; for other types the kind (moved out, deleted…) says more
    if (e.type === "work-order" || e.type === "ppm" || e.type === "work-request" || e.type === "defect" || e.type === "booking" || e.type === "lease" || e.type === "service" || e.type === "inspection") return TYPE_STYLE[e.type];
    return KIND_STYLE[e.kind] ?? TYPE_STYLE[e.type];
}

// Short words for a kind next to the type (timeline meta line)
export const KIND_LABEL: Record<string, string> = {
    "moved-in": "Moved in",
    "moved-out": "Moved out",
    installed: "Installed",
    moved: "Moved",
    status: "Status",
    disposed: "Disposed",
    deleted: "Deleted",
    issue: "Issued",
    return: "Returned",
    create: "Created",
    update: "Edited",
    delete: "Deleted",
    export: "Exported",
    // Tenant visits (Step 35)
    "to-book": "To book",
    proposed: "Proposed",
    confirmed: "Confirmed",
    rescheduled: "Moved",
    "change-requested": "New time asked",
    done: "Done",
    "no-access": "No access",
    cancelled: "Cancelled",
    // DLP defects (Step 36)
    reported: "Reported",
    // Facility bookings (Step 37)
    booked: "Booked",
    // Service requests (Step 43)
    ordered: "Ordered",
    // Leases / contracts (Step 38)
    created: "Drafted",
    note: "Note",
    // Rent (Step 39) — never an amount
    "cheque-bounced": "Cheque bounced",
    "deposit-refunded": "Deposit refunded",
};

// ---------- Statuses (work orders + requests + DLP defects) ----------

export const HISTORY_STATUS_LABEL: Record<string, string> = {
    OPEN: "Open",
    IN_PROGRESS: "In Progress",
    ON_HOLD: "On Hold",
    COMPLETED: "Completed",
    CLOSED: "Closed",
    CANCELLED: "Cancelled",
    SUBMITTED: "Submitted",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    CONVERTED: "Converted",
    // DLP defects only (CLOSED / CONVERTED / CANCELLED are shared)
    REPORTED: "Reported",
    ELIGIBLE: "Eligible",
    NOT_ELIGIBLE: "Not eligible",
    SENT: "Sent to contractor",
    INSPECTED: "Inspected",
    RECTIFIED: "Rectified",
    REOPENED: "Reopened",
    // Facility bookings only (COMPLETED / CANCELLED / REJECTED are shared)
    REQUESTED: "Waiting for approval",
    CONFIRMED: "Confirmed",
    NO_SHOW: "No-show",
    // Leases / contracts only (CANCELLED is shared)
    DRAFT: "Draft",
    SIGNED: "Signed",
    ACTIVE: "Active",
    RENEWED: "Renewed",
    TERMINATED: "Terminated",
    EXPIRED: "Expired",
    // Service requests (REQUESTED / APPROVED / IN_PROGRESS… are shared) and move-in / move-out forms (OPEN / SIGNED are shared)
    SCHEDULED: "Scheduled",
    DONE: "Done",
    UNSIGNED: "Closed, not signed by the resident",
};

export const HISTORY_STATUS_TONE: Record<string, BadgeTone> = {
    OPEN: "primary",
    IN_PROGRESS: "warning",
    ON_HOLD: "purple",
    COMPLETED: "teal",
    CLOSED: "success",
    CANCELLED: "neutral",
    SUBMITTED: "primary",
    APPROVED: "indigo",
    REJECTED: "danger",
    CONVERTED: "success",
    REPORTED: "primary",
    ELIGIBLE: "teal",
    NOT_ELIGIBLE: "neutral",
    SENT: "indigo",
    INSPECTED: "purple",
    RECTIFIED: "warning",
    REOPENED: "danger",
    REQUESTED: "warning",
    CONFIRMED: "success",
    NO_SHOW: "danger",
    DRAFT: "neutral",
    SIGNED: "primary",
    ACTIVE: "success",
    RENEWED: "teal",
    TERMINATED: "danger",
    EXPIRED: "neutral",
    SCHEDULED: "primary",
    DONE: "success",
    UNSIGNED: "indigo",
};

// Status filter: work-order statuses, then request-only ones, then defect-only ones, then booking-only ones, then contract ones
// (CANCELLED / CLOSED / CONVERTED / COMPLETED / REJECTED are shared)
export const HISTORY_STATUS_OPTIONS = [
    "OPEN", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CLOSED", "CANCELLED", "SUBMITTED", "APPROVED", "REJECTED", "CONVERTED",
    "REPORTED", "ELIGIBLE", "NOT_ELIGIBLE", "SENT", "INSPECTED", "RECTIFIED", "REOPENED",
    "REQUESTED", "CONFIRMED", "NO_SHOW",
    "DRAFT", "SIGNED", "ACTIVE", "RENEWED", "TERMINATED", "EXPIRED",
    "SCHEDULED", "DONE", "UNSIGNED",
].map((value) => ({
    value,
    label: HISTORY_STATUS_LABEL[value],
}));
