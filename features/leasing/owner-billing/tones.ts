/**
 * File: features/leasing/owner-billing/tones.ts
 * Purpose: Labels and badge colours of owner invoices, payments and commissions (Step 40). Client-safe.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { CommissionStatus } from "./commission-status";
import type { InvoiceStatus } from "./invoice-status";
import { OWNER_METHODS, type CommissionBasis, type CommissionPayer, type InvoiceLineKind, type InvoiceView, type OwnerPaymentMethod } from "./types";

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = { DRAFT: "Draft", ISSUED: "Issued", PART_PAID: "Part paid", PAID: "Paid", CANCELLED: "Cancelled", VOID: "Void" };
export const INVOICE_STATUS_TONE: Record<InvoiceStatus, BadgeTone> = { DRAFT: "neutral", ISSUED: "primary", PART_PAID: "warning", PAID: "success", CANCELLED: "neutral", VOID: "danger" };
export const INVOICE_VIEW_LABEL: Record<InvoiceView, string> = { "to-issue": "To issue", unpaid: "Unpaid" };

export const LINE_LABEL: Record<InvoiceLineKind, string> = { MANAGEMENT_FEE: "Management fee", FEE_CORRECTION: "Fee correction", COMMISSION: "Commission", EXTRA_WORK: "Extra work" };

export const OWNER_METHOD_LABEL: Record<OwnerPaymentMethod, string> = { CASH: "Cash", BANK_TRANSFER: "Bank transfer", CHEQUE: "Cheque", CARD: "Card", DEDUCTION: "Deducted from the rent" };
export const OWNER_METHOD_OPTIONS = OWNER_METHODS.map((value) => ({ value, label: OWNER_METHOD_LABEL[value] }));

export const COMMISSION_STATUS_LABEL: Record<CommissionStatus, string> = { DUE: "Due", APPROVED: "Approved", PAID: "Paid", CANCELLED: "Cancelled" };
export const COMMISSION_STATUS_TONE: Record<CommissionStatus, BadgeTone> = { DUE: "warning", APPROVED: "indigo", PAID: "success", CANCELLED: "neutral" };

export const PAYER_LABEL: Record<CommissionPayer, string> = { OWNER: "Owner", TENANT: "Tenant", COMPANY: "Our company" };
export const PAYER_OPTIONS = (Object.keys(PAYER_LABEL) as CommissionPayer[]).map((value) => ({ value, label: PAYER_LABEL[value] }));

export const BASIS_LABEL: Record<CommissionBasis, string> = { MONTHS_OF_RENT: "Months of rent", PERCENT_OF_ANNUAL_RENT: "% of the annual rent" };
export const BASIS_OPTIONS = (Object.keys(BASIS_LABEL) as CommissionBasis[]).map((value) => ({ value, label: BASIS_LABEL[value] }));
