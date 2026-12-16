/**
 * File: features/leasing/rent/tones.ts
 * Purpose: Labels and badge colours of the rent parts (Step 39): installments, aging, cheques, payment methods, deposits,
 *          deductions and settlements. Client-safe.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { ChequeStatus } from "./cheque-status";
import type { AgingBucket, ChequeView, DeductionKind, Deposit, DepositEntryType, DepositView, InstallmentStatus, NoticeStage, PaymentMethod, Receipt, RentView, SettlementStatus } from "./types";

export const INSTALLMENT_STATUS_LABEL: Record<InstallmentStatus, string> = { DUE: "Due", PART_PAID: "Part paid", PAID: "Paid", WAIVED: "Waived", CANCELLED: "Cancelled" };
export const INSTALLMENT_STATUS_TONE: Record<InstallmentStatus, BadgeTone> = { DUE: "primary", PART_PAID: "warning", PAID: "success", WAIVED: "neutral", CANCELLED: "neutral" };

export const AGING_LABEL: Record<AgingBucket, string> = { "0-30": "0–30 days", "31-60": "31–60 days", "61-90": "61–90 days", "over-90": "Over 90 days" };

export const RENT_VIEW_LABEL: Record<RentView, string> = { month: "Due this month", overdue: "Overdue", upcoming: "Next 30 days" };

export const CHEQUE_STATUS_LABEL: Record<ChequeStatus, string> = {
    RECEIVED: "In hand",
    DEPOSITED: "Deposited",
    CLEARED: "Cleared",
    BOUNCED: "Bounced",
    REPLACED: "Replaced",
    RETURNED_TO_TENANT: "Returned to tenant",
    CANCELLED: "Cancelled",
};
export const CHEQUE_STATUS_TONE: Record<ChequeStatus, BadgeTone> = {
    RECEIVED: "primary",
    DEPOSITED: "indigo",
    CLEARED: "success",
    BOUNCED: "danger",
    REPLACED: "neutral",
    RETURNED_TO_TENANT: "neutral",
    CANCELLED: "neutral",
};
export const CHEQUE_VIEW_LABEL: Record<ChequeView, string> = { "to-deposit": "To deposit", deposited: "At the bank", bounced: "Bounced", "in-hand": "In hand", "to-return": "Return to tenant" };

export const METHOD_LABEL: Record<PaymentMethod, string> = { CASH: "Cash", BANK_TRANSFER: "Bank transfer", CHEQUE: "Cheque", CARD: "Card", DEPOSIT: "From the deposit" };

export const DEPOSIT_VIEW_LABEL: Record<DepositView, string> = { held: "Held", "to-refund": "To refund" };

// "Held", "To refund", "Moved", "Settled"…
export function depositBadge(d: Pick<Deposit, "state" | "status">): { label: string; tone: BadgeTone } {
    if (d.state === "to-refund") return { label: "To refund", tone: "warning" };
    if (d.state === "held") return { label: "Held", tone: "success" };
    if (d.status === "MOVED") return { label: "Moved", tone: "neutral" };
    if (d.status === "FORFEITED") return { label: "Forfeited", tone: "danger" };
    if (d.status === "SETTLED") return { label: "Settled", tone: "neutral" };
    return { label: "Nothing held", tone: "neutral" };
}

export const ENTRY_LABEL: Record<DepositEntryType, string> = {
    RECEIVED: "Received",
    MOVED_IN: "Moved from",
    MOVED_OUT: "Moved to",
    DEDUCTED: "Deducted",
    REFUNDED: "Refunded",
    FORFEITED: "Forfeited",
    REVERSED: "Receipt voided",
};

export const DEDUCTION_LABEL: Record<DeductionKind, string> = { UNPAID_RENT: "Unpaid rent", DAMAGE: "Damage", CLEANING: "Cleaning", UTILITIES: "Utilities", OTHER: "Other" };

export const SETTLEMENT_LABEL: Record<SettlementStatus, string> = { REQUESTED: "Waiting for approval", APPROVED: "Approved — pay it out", REJECTED: "Rejected", REFUNDED: "Settled" };
export const SETTLEMENT_TONE: Record<SettlementStatus, BadgeTone> = { REQUESTED: "warning", APPROVED: "indigo", REJECTED: "danger", REFUNDED: "success" };

export const RECEIPT_TITLE: Record<Receipt["kind"], string> = { RENT: "Rent receipt", BOOKING_DEPOSIT: "Booking deposit receipt", SECURITY_DEPOSIT: "Security deposit receipt", OWNER_PAYMENT: "Owner payment receipt" };

// Overdue notices (Step 41)
export const NOTICE_STAGE_LABEL: Record<NoticeStage, string> = { OVERDUE: "Overdue notice", REMINDER_1: "First reminder", REMINDER_2: "Second reminder" };
