/**
 * File: features/leasing/tones.ts
 * Purpose: Labels and badge colours of the Leasing module (client-safe). Colours mean something: waiting = warning,
 *          active / accepted / leased = success, rejected / lost / ended = danger, closed = neutral.
 *          No lease rule here — states, bands and "expired" come from the API.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type {
    ContractStatus,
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
