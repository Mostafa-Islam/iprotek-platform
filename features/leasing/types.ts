/**
 * File: features/leasing/types.ts
 * Purpose: Types of the Leasing & Contracts module (Step 38) — ⚠ the shapes the API sends (src/leasing/*: toRow / findOne /
 *          formOptions). Amounts are numbers (QAR), plain dates "YYYY-MM-DD", timestamps ISO strings. Optional fields are
 *          undefined (data.ts turns the API's null into undefined). Client-safe: no server imports.
 */

import type { CommissionBasis, CommissionPayer } from "./owner-billing/types.ts";

// ---------- Enums (same values as the API) ----------

export const ENQUIRY_STATUSES = ["NEW", "VIEWING", "OFFERED", "WON", "LOST"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const ENQUIRY_SOURCES = ["WALK_IN", "PHONE", "WEBSITE", "AGENT", "REFERRAL", "OTHER"] as const;
export type EnquirySource = (typeof ENQUIRY_SOURCES)[number];

export const VIEWING_OUTCOMES = ["INTERESTED", "NOT_INTERESTED", "THINKING", "NO_SHOW"] as const;
export type ViewingOutcome = (typeof VIEWING_OUTCOMES)[number];

export const OFFER_STATUSES = ["DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED", "ACCEPTED", "CONTRACTED", "WITHDRAWN", "EXPIRED"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const OFFER_VIEWS = ["to-approve", "open", "expired"] as const;
export type OfferView = (typeof OFFER_VIEWS)[number];

export const CONTRACT_STATUSES = ["DRAFT", "SIGNED", "ACTIVE", "RENEWED", "TERMINATED", "EXPIRED", "CANCELLED"] as const;
export type ContractStatus = (typeof CONTRACT_STATUSES)[number];
export type ContractKind = "TENANT_LEASE" | "MANAGEMENT";

export const PAYMENT_FREQUENCIES = ["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY"] as const;
export type PaymentFrequency = (typeof PAYMENT_FREQUENCIES)[number];

export const FURNISHINGS = ["UNFURNISHED", "SEMI_FURNISHED", "FURNISHED"] as const;
export type Furnishing = (typeof FURNISHINGS)[number];

export const UNIT_LEASING_STATES = ["LEASED", "UNDER_OFFER", "VACANT", "OFF_MARKET"] as const;
export type UnitLeasingState = (typeof UNIT_LEASING_STATES)[number];

export type PartyType = "INDIVIDUAL" | "COMPANY";
export type RecordStatus = "ACTIVE" | "INACTIVE";
export type LeasingEventType = "CREATED" | "UPDATED" | "STATUS_CHANGED" | "VIEWING" | "DOCUMENT" | "NOTE" | "RENT" | "OWNER_BILLING"; // money lines: RENT only with rent.view, OWNER_BILLING with owner-billing.view

// ---------- Shared ----------

// One line of a leasing timeline (enquiry, offer or contract)
export type LeasingEvent = { id: string; type: LeasingEventType; message: string; actorName: string; at: string };

export type PartyRef = { id: string; code: string; name: string; type: PartyType };
export type AgentRef = { id: string; code: string; name: string };

// ---------- Enquiries ----------

export type Enquiry = {
    id: string;
    code: string; // ENQ-000001
    status: EnquiryStatus;
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    units: { id: string; number: string }[]; // units the prospect likes
    partyId?: string;
    party?: PartyRef;
    prospectName: string;
    prospectPhone: string;
    prospectEmail?: string;
    budgetMonthly?: number; // QAR per month
    wantedFrom?: string;
    unitType?: string;
    source: EnquirySource;
    agentName?: string; // typed, or…
    agentPartyId?: string; // …a party marked as agent (Step 40)
    agentParty?: AgentRef;
    assignedToId?: string;
    assignedToName?: string; // the leasing officer
    notes?: string;
    lostReason?: string;
    closedAt?: string;
    viewingCount: number;
    offerCount: number;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
};

// at = the instant; date / time = the same in the company time zone (from the API, for the edit form)
export type Viewing = { id: string; unitId: string; unitNumber: string; at: string; date: string; time: string; outcome?: ViewingOutcome; notes?: string; createdByName: string };

// An offer as the enquiry page lists it
export type EnquiryOffer = {
    id: string;
    code: string;
    status: OfferStatus;
    unitNumber: string;
    monthlyRent: number;
    startDate: string;
    endDate: string;
    validUntil: string;
    contract?: { id: string; code: string };
};

export type EnquiryDetail = Enquiry & { viewings: Viewing[]; offers: EnquiryOffer[]; events: LeasingEvent[] };

// ---------- Offers ----------

export type Offer = {
    id: string;
    code: string; // OFR-000001
    status: OfferStatus;
    enquiryId: string;
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    unitId: string;
    unitNumber: string;
    unitType: string;
    areaSqm?: number;
    monthlyRent: number;
    askingRent?: number; // copied when submitted (for the approver)
    paymentFrequency: PaymentFrequency;
    chequeCount: number;
    depositAmount?: number;
    freeMonths: number;
    startDate: string;
    termMonths: number;
    endDate: string;
    terms?: string;
    validUntil: string;
    expired: boolean; // computed by the API (open and past "valid until")
    submittedByMe: boolean; // four-eyes: this user can't approve it
    submittedAt?: string;
    decidedByName?: string;
    decidedAt?: string;
    decisionNote?: string;
    closedAt?: string;
    enquiry: { id: string; code: string; status: EnquiryStatus; prospectName: string; prospectPhone: string; partyId?: string; assignedToName?: string };
    contract?: { id: string; code: string; status: ContractStatus };
    agentParty?: AgentRef; // Step 40
    createdByName: string;
    createdAt: string;
    updatedAt: string;
};

export type OfferDetail = Offer & { events: LeasingEvent[] };

// ---------- Units ----------

export type LeasableUnit = {
    id: string;
    number: string;
    type: string;
    areaSqm?: number;
    occupied: boolean; // core: an ACTIVE resident lives here
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    levelCode: string;
    levelName: string;
    leasable: boolean;
    configured: boolean; // leasing data saved once
    askingRent?: number;
    furnishing?: Furnishing;
    parkingSpaces: number;
    notes?: string;
    state: UnitLeasingState; // from the API
    lease?: { id: string; code: string; tenantName?: string; startDate: string; endDate: string };
    pendingLease?: { id: string; code: string; status: ContractStatus };
    openOffers: { id: string; code: string; status: OfferStatus }[];
};

// ---------- Parties ----------

export type Party = {
    id: string;
    code: string; // PTY-0001
    type: PartyType;
    name: string;
    nameAr?: string;
    idType?: string;
    idNumber?: string; // masked in lists ("•••1234")
    crNumber?: string;
    phone: string;
    email?: string;
    city?: string;
    zone?: string;
    street?: string;
    buildingNo?: string;
    contactName?: string;
    contactPhone?: string;
    contactEmail?: string;
    contactIdType?: string;
    contactIdNumber?: string; // masked in lists
    notes?: string;
    isAgent: boolean; // agent / broker (Step 40)
    status: RecordStatus;
    ownerContracts: number;
    tenantContracts: number;
    agentContracts: number;
    enquiries: number;
    createdByName: string;
    createdAt: string;
};

export type PartyContract = {
    id: string;
    code: string;
    kind: ContractKind;
    status: ContractStatus;
    role: "owner" | "tenant" | "agent";
    startDate: string;
    endDate: string;
    buildingCode: string;
    buildingName: string;
    unitNumbers: string[];
};

// Full ID numbers only for users with leasing.edit (the API decides: idNumbersMasked)
export type PartyDetail = Party & { idNumbersMasked: boolean; contracts: PartyContract[] };

// ---------- Form lists (GET /leasing/form-options) ----------

export type LeasingSettings = {
    offerApproval: "ALWAYS" | "BELOW_ASKING" | "NEVER";
    fourEyes: boolean;
    defaultTermMonths: number;
    defaultNoticeMonths: number;
    defaultDepositMonths: number;
    defaultChequeCount: number;
    requireRegistrationToActivate: boolean;
    offerValidDays: number;
    commissionBasis: CommissionBasis; // Step 40
    commissionValue: number;
    commissionPayer: CommissionPayer;
    commissionOnRenewal: boolean;
    commissionFourEyes: boolean;
};

export type LeasingFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    units: { id: string; number: string; type: string; areaSqm?: number; buildingId: string; levelCode: string; levelName: string; leasable: boolean; askingRent?: number }[];
    parties: { id: string; code: string; name: string; type: PartyType; phone: string; email?: string; isAgent: boolean }[];
    officers: { id: string; name: string }[];
    masterTenants: { id: string; name: string; unitId: string; leaseStart?: string; leaseEnd?: string }[];
    defaults: LeasingSettings;
};

// ---------- Contracts (Step 38b-2) ----------

export const FEE_TYPES = ["PERCENT", "FIXED"] as const;
export type FeeType = (typeof FEE_TYPES)[number];

export const MANAGEMENT_SERVICES = ["LEASING", "RENT_COLLECTION", "MAINTENANCE", "CLEANING", "SECURITY", "TENANT_RELATIONS", "ACCOUNTING", "UTILITIES"] as const;
export type ManagementService = (typeof MANAGEMENT_SERVICES)[number];

export const EXPIRING_FILTERS = ["90", "60", "30", "ended"] as const;
export type ExpiringFilter = (typeof EXPIRING_FILTERS)[number];

// THE expiry info, computed by the API (lease-rules.ts expiryInfo) — the front end has no expiry rule
export type ExpiryState = "none" | "not-started" | "active" | "expiring" | "renewal-signed" | "ended";
export type Expiry = { state: ExpiryState; daysLeft?: number; band?: 30 | 60 | 90; alert?: "expiring" | "ended"; startsIn?: number };

export type ContractPartyRef = { id: string; code: string; name: string; type: PartyType; phone: string; email?: string; contactName?: string };
export type ContractRef = { id: string; code: string; status: ContractStatus };

export type Contract = {
    id: string;
    code: string; // LSE-000001 / MGT-0001
    kind: ContractKind;
    status: ContractStatus;
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    units: { id: string; number: string }[];
    wholeBuilding: boolean; // management agreement without units
    ownerParty: ContractPartyRef;
    tenantParty?: ContractPartyRef;
    resident?: { id: string; name: string; status: "ACTIVE" | "INACTIVE" | "PENDING" };
    residentWarning?: string; // "Tenant moved out in Users — close the lease" (from the API)
    startDate: string;
    endDate: string;
    monthlyRent?: number;
    paymentFrequency?: PaymentFrequency;
    chequeCount?: number;
    depositAmount?: number;
    freeMonths: number;
    feeType?: FeeType;
    feeValue?: number;
    services: ManagementService[];
    agent?: AgentRef; // leases: agent + commission terms (Step 40)
    commissionBasis?: CommissionBasis;
    commissionValue?: number;
    commissionPayer?: CommissionPayer;
    noticeMonths: number;
    registrationNumber?: string;
    registrationDate?: string;
    signedOn?: string;
    activatedOn?: string;
    noticeGivenOn?: string;
    plannedEndDate?: string;
    endedOn?: string;
    endReason?: string;
    offer?: { id: string; code: string };
    renewal?: ContractRef; // the contract that renews this one
    renewalOf?: ContractRef; // the contract this one renews
    expiry: Expiry;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
};

export const CONTRACT_DOCUMENT_KINDS = ["SIGNED_CONTRACT", "ADDENDUM", "REGISTRATION", "ID_COPY", "OTHER"] as const;
export type ContractDocumentKind = (typeof CONTRACT_DOCUMENT_KINDS)[number];
export type ContractDocument = { id: string; kind: ContractDocumentKind; title?: string; fileName: string; mimeType: string; size: number; uploadedByName: string; createdAt: string };

// documents = undefined → no contract-documents.view (the card is hidden)
export type ContractDetail = Contract & { renewalTerms?: string; terms?: string; notes?: string; events: LeasingEvent[]; documents?: ContractDocument[] };

// Limits of contract documents (same as the API)
export const MAX_CONTRACT_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const MAX_CONTRACT_DOCUMENTS = 20;
