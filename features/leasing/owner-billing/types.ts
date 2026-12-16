/**
 * File: features/leasing/owner-billing/types.ts
 * Purpose: Types of owner invoices, statements, remittances and agents' commissions (Step 40) — ⚠ the shapes the API sends
 *          (src/leasing/owner-billing, commissions). Amounts are numbers (QAR), plain dates "YYYY-MM-DD"; optional fields are
 *          undefined (data.ts). Fee, correction, net and "out of date" are computed by the API — no money rule here. Client-safe.
 */
import type { EmailStatus } from "../../email-log/types.ts";
import type { CompanyHeader, PaymentMethod } from "../rent/types.ts";
import type { FeeType, PaymentFrequency } from "../types.ts";
import type { CommissionStatus } from "./commission-status.ts";
import type { InvoiceStatus } from "./invoice-status.ts";

// Quick views (filtered by the API, the same numbers as the dashboard)
export const INVOICE_VIEWS = ["to-issue", "unpaid"] as const;
export type InvoiceView = (typeof INVOICE_VIEWS)[number];
export const COMMISSION_VIEWS = ["due"] as const;
export type CommissionView = (typeof COMMISSION_VIEWS)[number];

// What the office may choose (DEDUCTION is made by a remittance)
export const OWNER_METHODS = ["CASH", "BANK_TRANSFER", "CHEQUE", "CARD"] as const;
export type OwnerPaymentMethod = (typeof OWNER_METHODS)[number] | "DEDUCTION";

export type InvoiceLineKind = "MANAGEMENT_FEE" | "FEE_CORRECTION" | "COMMISSION" | "EXTRA_WORK";
export type InvoiceLine = { id: string; kind: InvoiceLineKind; description: string; amount: number; reference?: string };

// ---------- Invoices ----------

export type OwnerInvoice = {
    id: string;
    code: string; // OINV-000001
    status: InvoiceStatus;
    agreementId: string;
    agreementCode: string;
    ownerId: string;
    ownerName: string;
    buildingId: string;
    buildingName: string;
    periodStart: string;
    periodEnd: string;
    rentCollected: number;
    rentCorrection: number; // ± late changes of earlier invoiced periods
    total: number;
    paid: number;
    balance: number;
    issuedOn?: string;
    remittance?: { id: string; amount: number; deducted: number; paidOn: string };
};

export type OwnerPayment = {
    id: string;
    paidOn: string;
    amount: number; // negative = the reversal of a voided one
    method: OwnerPaymentMethod;
    reference?: string;
    note?: string;
    receipt?: { id: string; code: string };
    reversal: boolean;
    voided: boolean;
    actorName: string;
};

type Owner = { id: string; code: string; name: string; nameAr?: string; phone: string; email?: string; crNumber?: string };

export type OwnerInvoiceDetail = OwnerInvoice & {
    company: CompanyHeader;
    owner: Owner;
    unitNumbers: string[]; // none = the whole building
    feeType: FeeType;
    feeValue: number;
    notes?: string;
    lines: InvoiceLine[];
    payments: OwnerPayment[];
    amountInWords: string;
    outOfDate: boolean; // a draft: the rent or the commissions changed → recalculate
    issuedByName?: string;
    closeReason?: string;
    closedByName?: string;
    createdByName: string;
    createdAt: string;
};

export type OwnerBillingOptions = {
    owners: { id: string; code: string; name: string }[];
    buildings: { id: string; code: string; name: string }[];
    agreements: { id: string; code: string; ownerId: string; ownerName: string; buildingName: string; frequency: PaymentFrequency }[];
    suggestedMonth: string; // "YYYY-MM" = last month
    missing: { agreementId: string; agreementCode: string; ownerName: string; buildingName: string; periodStart: string; periodEnd: string }[]; // last finished period without an invoice
    today: string;
};

export type GenerateResult = { created: { id: string; code: string; agreementCode: string }[]; skipped: { agreementCode: string; reason: string }[] };

// ---------- Statements ----------

export type StatementFigures = {
    rentCollected: number;
    rentCorrection: number;
    collected: number;
    fee: number;
    extraWorks: number;
    commissions: number;
    invoiceTotal: number;
    paidByOwner: number; // paid to us apart — not deducted again
    toDeduct: number;
    net: number;
    ownerOwes: number;
};

// One agreement + period (id = its invoice)
export type OwnerStatementRow = OwnerInvoice & { statement: StatementFigures };

export type OwnerStatementDetail = Omit<OwnerStatementRow, "remittance"> & {
    company: CompanyHeader;
    owner: Owner;
    unitNumbers: string[];
    netInWords: string;
    lines: InvoiceLine[];
    payments: { id: string; receivedOn: string; amount: number; method: PaymentMethod; receiptCode?: string; contractCode: string; tenantName: string; unitNumber: string }[];
    changedSince: number; // the rent of the period changed after the invoice was issued → corrected on the next one
    remittance?: { id: string; amount: number; deducted: number; paidOn: string; method?: string; reference?: string; notes?: string; recordedByName: string };
    canRemit: boolean;
    remitDeducted: { deducted: number; amount: number };
    remitFull: { deducted: number; amount: number };
};

// ---------- Monthly reports (Step 41) ----------

// RUNNING = the month isn't over · HELD = its invoice isn't issued · READY (the rule is the API's)
export type MonthlyReportState = "RUNNING" | "HELD" | "READY";

export type MonthlyReportRow = {
    agreementId: string;
    agreementCode: string;
    ownerId: string;
    ownerName: string;
    ownerEmail?: string;
    buildingName: string;
    periodStart: string;
    periodEnd: string;
    invoice?: { id: string; code: string; status: InvoiceStatus };
    state: MonthlyReportState;
    sent?: { email?: { status: EmailStatus; to: string; sentAt?: string; lastError?: string; canResend: boolean }; createdAt: string; byName: string };
};

export type MonthlyReportList = {
    month: string; // "YYYY-MM"
    lastMonth: string;
    automatic?: number; // sent by itself from this day on; missing = only by hand
    rows: MonthlyReportRow[];
};

// ---------- Commissions ----------

export const COMMISSION_BASES = ["MONTHS_OF_RENT", "PERCENT_OF_ANNUAL_RENT"] as const;
export type CommissionBasis = (typeof COMMISSION_BASES)[number];
export const COMMISSION_PAYERS = ["OWNER", "TENANT", "COMPANY"] as const;
export type CommissionPayer = (typeof COMMISSION_PAYERS)[number];

export type Commission = {
    id: string;
    code: string; // COM-000001
    status: CommissionStatus;
    payer: CommissionPayer;
    termsText: string; // "0.5 month(s) of rent"
    amount: number;
    agent: { id: string; code: string; name: string };
    contractId: string;
    contractCode: string;
    renewal: boolean;
    tenantName: string;
    ownerName: string;
    unitNumber: string;
    buildingId: string;
    buildingName: string;
    invoice?: { id: string; code: string; status: InvoiceStatus }; // payer OWNER: billed on it
    approvedByName?: string;
    paidOn?: string;
    method?: OwnerPaymentMethod;
    reference?: string;
    paidByName?: string;
    cancelReason?: string;
    createdByName: string;
    createdAt: string;
};

// What the user may do (owner-billing.*)
export type OwnerBillingCan = { create: boolean; edit: boolean; approve: boolean };
