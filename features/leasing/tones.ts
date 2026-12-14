/**
 * File: features/leasing/tones.ts
 * Purpose: Labels and badge colours of the Leasing module (client-safe). Colours mean something: waiting = warning,
 *          active / accepted / leased = success, rejected / lost / ended = danger, closed = neutral.
 *          No lease rule here — states, bands and "expired" come from the API.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type {
    ContractDocumentKind,
    ContractStatus,
    ExpiringFilter,
    Expiry,
    FeeType,
    ManagementService,
    EnquirySource,
    EnquiryStatus,
    Furnishing,
    OfferStatus,
    OfferView,
    PaymentFrequency,
    UnitLeasingState,
    ViewingOutcome,
} from "./types";

// "KEY" → { value, label } options for selects
const options = <K extends string>(labels: Record<K, string>) => (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));

export const ENQUIRY_STATUS_LABEL: Record<EnquiryStatus, string> = { NEW: "New", VIEWING: "Viewing", OFFERED: "Offered", WON: "Won", LOST: "Lost" };
export const ENQUIRY_STATUS_TONE: Record<EnquiryStatus, BadgeTone> = { NEW: "primary", VIEWING: "indigo", OFFERED: "warning", WON: "success", LOST: "danger" };

export const SOURCE_LABEL: Record<EnquirySource, string> = { WALK_IN: "Walk-in", PHONE: "Phone", WEBSITE: "Website", AGENT: "Agent / broker", REFERRAL: "Referral", OTHER: "Other" };
export const SOURCE_OPTIONS = options(SOURCE_LABEL);

export const OUTCOME_LABEL: Record<ViewingOutcome, string> = { INTERESTED: "Interested", NOT_INTERESTED: "Not interested", THINKING: "Thinking about it", NO_SHOW: "Didn't come" };
export const OUTCOME_TONE: Record<ViewingOutcome, BadgeTone> = { INTERESTED: "success", NOT_INTERESTED: "danger", THINKING: "warning", NO_SHOW: "neutral" };
export const OUTCOME_OPTIONS = options(OUTCOME_LABEL);

export const OFFER_STATUS_LABEL: Record<OfferStatus, string> = {
    DRAFT: "Draft",
    PENDING_APPROVAL: "Waiting for approval",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    ACCEPTED: "Accepted",
    CONTRACTED: "Contracted",
    WITHDRAWN: "Withdrawn",
    EXPIRED: "Expired",
};
export const OFFER_STATUS_TONE: Record<OfferStatus, BadgeTone> = {
    DRAFT: "neutral",
    PENDING_APPROVAL: "warning",
    APPROVED: "primary",
    REJECTED: "danger",
    ACCEPTED: "success",
    CONTRACTED: "teal",
    WITHDRAWN: "neutral",
    EXPIRED: "neutral",
};
export const OFFER_STATUS_OPTIONS = options(OFFER_STATUS_LABEL);
export const OFFER_VIEW_LABEL: Record<OfferView, string> = { "to-approve": "To approve", open: "Open", expired: "Past “valid until”" };

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
    DRAFT: "Draft",
    SIGNED: "Signed",
    ACTIVE: "Active",
    RENEWED: "Renewed",
    TERMINATED: "Terminated",
    EXPIRED: "Expired",
    CANCELLED: "Cancelled",
};
export const CONTRACT_STATUS_TONE: Record<ContractStatus, BadgeTone> = {
    DRAFT: "neutral",
    SIGNED: "primary",
    ACTIVE: "success",
    RENEWED: "teal",
    TERMINATED: "danger",
    EXPIRED: "neutral",
    CANCELLED: "neutral",
};

export const FREQUENCY_LABEL: Record<PaymentFrequency, string> = { MONTHLY: "Monthly", QUARTERLY: "Quarterly", HALF_YEARLY: "Every 6 months", YEARLY: "Yearly" };
export const FREQUENCY_OPTIONS = options(FREQUENCY_LABEL);

export const FURNISHING_LABEL: Record<Furnishing, string> = { UNFURNISHED: "Unfurnished", SEMI_FURNISHED: "Semi-furnished", FURNISHED: "Furnished" };
export const FURNISHING_OPTIONS = options(FURNISHING_LABEL);

export const UNIT_STATE_LABEL: Record<UnitLeasingState, string> = { LEASED: "Leased", UNDER_OFFER: "Under offer", VACANT: "Vacant", OFF_MARKET: "Off market" };
export const UNIT_STATE_TONE: Record<UnitLeasingState, BadgeTone> = { LEASED: "success", UNDER_OFFER: "warning", VACANT: "primary", OFF_MARKET: "neutral" };
export const UNIT_STATE_OPTIONS = options(UNIT_STATE_LABEL);

export const PARTY_TYPE_LABEL = { INDIVIDUAL: "Person", COMPANY: "Company" } as const;

// ---------- Contracts (Step 38b-2) ----------

export const CONTRACT_KIND_LABEL = { TENANT_LEASE: "Tenant lease", MANAGEMENT: "Management agreement" } as const;

export const FEE_TYPE_LABEL: Record<FeeType, string> = { PERCENT: "% of rent collected", FIXED: "Fixed QAR per period" };

export const SERVICE_LABEL: Record<ManagementService, string> = {
    LEASING: "Leasing",
    RENT_COLLECTION: "Rent collection",
    MAINTENANCE: "Maintenance",
    CLEANING: "Cleaning",
    SECURITY: "Security",
    TENANT_RELATIONS: "Tenant relations",
    ACCOUNTING: "Accounting",
    UTILITIES: "Utilities",
};
export const SERVICE_OPTIONS = options(SERVICE_LABEL);

export const DOCUMENT_KIND_LABEL: Record<ContractDocumentKind, string> = {
    SIGNED_CONTRACT: "Signed contract",
    ADDENDUM: "Addendum",
    REGISTRATION: "Registration certificate",
    ID_COPY: "ID copy",
    OTHER: "Other",
};
export const DOCUMENT_KIND_OPTIONS = options(DOCUMENT_KIND_LABEL);

export const EXPIRING_LABEL: Record<ExpiringFilter, string> = { "90": "Ending ≤ 90 days", "60": "≤ 60 days", "30": "≤ 30 days", ended: "Ended — not renewed" };

// The expiry badge: text + colour of the API's expiry info (no date maths here), or null = no badge
export function expiryBadge(e: Expiry): { tone: BadgeTone; text: string } | null {
    const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
    switch (e.state) {
        case "not-started":
            return e.startsIn ? { tone: "primary", text: `Starts in ${days(e.startsIn)}` } : { tone: "primary", text: "Starts today — activate it" };
        case "expiring":
            return { tone: e.band === 30 ? "danger" : "warning", text: e.daysLeft === 0 ? "Ends today" : `Ends in ${days(e.daysLeft ?? 0)}` };
        case "ended":
            return { tone: "danger", text: "Ended — not renewed" };
        case "renewal-signed":
            return { tone: "teal", text: "Renewal signed" };
        default:
            return null;
    }
}
