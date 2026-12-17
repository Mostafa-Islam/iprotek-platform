/**
 * File: features/leasing/rent/types.ts
 * Purpose: Types of the rent parts of the Leasing module (Step 39) — ⚠ the shapes the API sends (src/leasing/rent, cheques,
 *          deposits). Amounts are numbers (QAR), plain dates "YYYY-MM-DD"; optional fields are undefined (data.ts turns the
 *          API's null into undefined). Balance, overdue, aging, top-up due and "return to the tenant" are computed by the API —
 *          the front end has no rent rule. Client-safe: no server imports.
 */
import type { EmailStatus } from "../../email-log/types.ts";
import type { ContractStatus, OfferStatus } from "../types.ts";
import type { ChequeStatus } from "./cheque-status.ts";

// ---------- Enums (same values as the API) ----------

export const INSTALLMENT_STATUSES = ["DUE", "PART_PAID", "PAID", "WAIVED", "CANCELLED"] as const;
export type InstallmentStatus = (typeof INSTALLMENT_STATUSES)[number];

export const AGING_BUCKETS = ["0-30", "31-60", "61-90", "over-90"] as const;
export type AgingBucket = (typeof AGING_BUCKETS)[number];

export const RENT_VIEWS = ["month", "overdue", "upcoming"] as const;
export type RentView = (typeof RENT_VIEWS)[number];

export const CHEQUE_VIEWS = ["to-deposit", "deposited", "bounced", "in-hand", "to-return"] as const;
export type ChequeView = (typeof CHEQUE_VIEWS)[number];

export const DEPOSIT_VIEWS = ["held", "to-refund"] as const;
export type DepositView = (typeof DEPOSIT_VIEWS)[number];

export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "CHEQUE" | "CARD" | "DEPOSIT";
export const OFFICE_METHODS = ["CASH", "BANK_TRANSFER", "CARD"] as const; // rent typed by the office
export const DEPOSIT_METHODS = ["CASH", "BANK_TRANSFER", "CHEQUE", "CARD"] as const;

export const DEDUCTION_KINDS = ["UNPAID_RENT", "DAMAGE", "CLEANING", "UTILITIES", "OTHER"] as const;
export type DeductionKind = (typeof DEDUCTION_KINDS)[number];

export type DepositEntryType = "RECEIVED" | "MOVED_IN" | "MOVED_OUT" | "DEDUCTED" | "REFUNDED" | "FORFEITED" | "REVERSED";
export type SettlementStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "REFUNDED";

export type ReceiptRef = { id: string; code: string };

// ---------- Installments ----------

export type Installment = {
    id: string;
    number: number;
    periodStart: string;
    periodEnd: string;
    dueDate: string;
    amount: number;
    paid: number;
    waived: number;
    balance: number;
    status: InstallmentStatus;
    settledBefore: boolean; // waived because it was settled before the system
    note?: string;
    overdue: boolean; // THE arrears rule (API)
    daysLate: number;
    bucket?: AgingBucket;
};

// A row of /rent: an installment with its lease
export type RentRow = Installment & { contractId: string; contractCode: string; tenantName: string; unitNumber: string; buildingId: string; buildingName: string };
export type RentList = { rows: RentRow[]; totals: { count: number; amount: number; paid: number; balance: number }; graceDays: number };

// ---------- Payments ----------

export type Payment = {
    id: string;
    receivedOn: string;
    amount: number;
    method: PaymentMethod;
    reference?: string;
    notes?: string;
    status: "ACTIVE" | "VOIDED";
    voidReason?: string;
    recordedByName: string;
    receipt?: ReceiptRef;
    allocations: { installmentNumber: number; amount: number }[];
    credit: number; // not used yet (tenant credit)
};

// ---------- Cheques ----------

export type Cheque = {
    id: string;
    contractId: string;
    contractCode: string;
    tenantName: string;
    unitNumber: string;
    buildingId: string;
    buildingName: string;
    chequeNumber: string;
    bankName: string;
    drawerName: string;
    amount: number;
    chequeDate: string;
    status: ChequeStatus;
    installmentNumber: number;
    installmentDue?: string;
    scheduled: boolean; // false = the lease isn't active yet
    returnReason?: string; // why it must go back to the tenant (API rule)
    receivedOn: string;
    depositedOn?: string;
    clearedOn?: string;
    bouncedOn?: string;
    bounceReason?: string;
    bankCharge?: number;
    closedOn?: string;
    closeNote?: string;
    notes?: string;
    receipt?: ReceiptRef;
    replaces?: { id: string; chequeNumber: string };
    replacedBy?: { id: string; chequeNumber: string };
    recordedByName: string;
};

export type ChequeSuggestion = { installmentNumber: number; amount: number; chequeDate: string };

// ---------- Deposits ----------

export type DepositEntry = {
    id: string;
    type: DepositEntryType;
    amount: number; // + in, − out
    onDate: string;
    method?: PaymentMethod;
    reference?: string;
    relatedCode?: string;
    note?: string;
    actorName: string;
    receipt?: ReceiptRef;
    voided: boolean;
};

export type Settlement = {
    id: string;
    status: SettlementStatus;
    heldAmount: number;
    deductionTotal: number;
    refundAmount: number;
    notes?: string;
    requestedByName: string;
    decidedByName?: string;
    decisionNote?: string;
    refundedOn?: string;
    method?: PaymentMethod;
    reference?: string;
    createdAt: string;
    deductions: { id: string; kind: DeductionKind; amount: number; reason: string; workOrderCode?: string }[];
};

export type Deposit = {
    id?: string; // undefined = nothing received yet (lease card)
    kind: "BOOKING" | "SECURITY";
    status?: "HELD" | "MOVED" | "SETTLED" | "FORFEITED";
    state: "held" | "to-refund" | "closed";
    heldAmount: number;
    entries: DepositEntry[];
    settlements: Settlement[];
};

// A row of /deposits
export type DepositRow = Deposit & {
    id: string;
    agreedAmount?: number;
    contract?: { id: string; code: string; status: ContractStatus };
    offer?: { id: string; code: string; status: OfferStatus };
    partyName: string;
    unitNumber: string;
    buildingId: string;
    buildingName: string;
    createdAt: string;
};

// A deduction proposed by a move-out form (Step 43): a suggestion for the settlement, no money moves
export type DepositClaim = { id: string; sourceCode: string; reason: string; amount: number; createdByName: string; createdAt: string };

// The deposit card of a lease
export type LeaseDeposit = Deposit & { agreed?: number; carriedOver: number; topUpDue: number; canReceive: boolean; canSettle: boolean; rentOwed: number; requestedByMe: boolean; claims: DepositClaim[] };

export type OfferDeposit = { canReceive: boolean; deposit?: DepositRow };

// ---------- One lease ----------

export type LeaseMoney = {
    contractId: string;
    contractCode: string;
    contractStatus: ContractStatus;
    tenantName: string;
    installments: Installment[];
    preview: { number: number; periodStart: string; periodEnd: string; dueDate: string; amount: number }[]; // before activation
    canGenerate: boolean;
    canReceiveCheques: boolean;
    chequeSuggestions: ChequeSuggestion[];
    totals: { billed: number; paid: number; balance: number; overdue: number; overdueCount: number; credit: number };
    payments: Payment[];
    cheques: Cheque[];
    deposit: LeaseDeposit;
    settings: { graceDays: number; bouncedChequeFee: number; refundFourEyes: boolean };
    today: string; // company today
};

// ---------- Print pages ----------

export type CompanyHeader = { name: string; nameAr?: string; crNumber?: string; phone?: string; address?: string };

export type Receipt = {
    id: string;
    code: string;
    kind: "RENT" | "BOOKING_DEPOSIT" | "SECURITY_DEPOSIT" | "OWNER_PAYMENT";
    company: CompanyHeader;
    payerName: string;
    date: string;
    amount: number;
    amountInWords: string;
    method: string; // label from the API
    reference?: string;
    periods: { number: number; periodStart: string; periodEnd: string; amount: number }[];
    contract?: { id: string; code: string };
    offer?: { id: string; code: string };
    invoice?: { id: string; code: string }; // OWNER_PAYMENT (Step 40)
    unitNumber: string;
    buildingName: string;
    voided: boolean;
    voidReason?: string;
    receivedByName: string;
    createdAt: string;
};

export type Statement = {
    company: CompanyHeader;
    contract: { id: string; code: string; startDate: string; endDate: string; monthlyRent?: number };
    tenantName: string;
    unitNumber: string;
    buildingName: string;
    today: string;
    lines: { date: string; text: string; charge?: number; credit?: number; balance: number }[];
    balance: number; // positive = the tenant owes
    depositHeld: number;
};

// ---------- Overdue notices (Step 41) ----------

export type NoticeStage = "OVERDUE" | "REMINDER_1" | "REMINDER_2";

export type LeaseNotices = {
    automatic: boolean; // switched on in Settings → Email
    recipientEmail?: string; // missing = the tenant has no address
    rows: {
        id: string;
        stage: NoticeStage;
        installmentNumber: number;
        periodStart: string;
        periodEnd: string;
        dueDate: string;
        balance: number; // still to pay when it was made
        toEmail: string;
        emailStatus?: EmailStatus;
        sentAt?: string;
        note?: string; // why it failed / was cancelled
        createdAt: string;
    }[];
};

// What the user may do with money (rent.*)
export type RentCan = { create: boolean; edit: boolean; approve: boolean };
