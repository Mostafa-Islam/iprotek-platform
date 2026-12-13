/**
 * File: features/leasing/status.ts
 * Purpose: The 3 leasing flows (enquiry, offer, contract) — ⚠ COPY of the API's src/leasing/leasing-status.ts (change
 *          both). Used only to show the buttons the API will accept; the API is the lock. Pure (no "@/" imports) so
 *          status.test.mts can run it. The front end has NO lease rule (expiry, overlap, activation dates come from the API).
 */
import type { ContractStatus, EnquiryStatus, OfferStatus } from "./types.ts";

export const ENQUIRY_TRANSITIONS: Record<EnquiryStatus, readonly EnquiryStatus[]> = {
    NEW: ["VIEWING", "OFFERED", "LOST"],
    VIEWING: ["OFFERED", "LOST"],
    OFFERED: ["VIEWING", "WON", "LOST"],
    WON: [],
    LOST: [],
};

export const OFFER_TRANSITIONS: Record<OfferStatus, readonly OfferStatus[]> = {
    DRAFT: ["PENDING_APPROVAL", "APPROVED", "WITHDRAWN"],
    PENDING_APPROVAL: ["APPROVED", "REJECTED", "WITHDRAWN", "EXPIRED"],
    APPROVED: ["ACCEPTED", "WITHDRAWN", "EXPIRED"],
    ACCEPTED: ["CONTRACTED", "WITHDRAWN"],
    REJECTED: [],
    CONTRACTED: [],
    WITHDRAWN: [],
    EXPIRED: [],
};

export const CONTRACT_TRANSITIONS: Record<ContractStatus, readonly ContractStatus[]> = {
    DRAFT: ["SIGNED", "CANCELLED"],
    SIGNED: ["ACTIVE", "CANCELLED"],
    ACTIVE: ["RENEWED", "TERMINATED", "EXPIRED"],
    RENEWED: [],
    TERMINATED: [],
    EXPIRED: [],
    CANCELLED: [],
};

export const OPEN_ENQUIRY_STATUSES: EnquiryStatus[] = ["NEW", "VIEWING", "OFFERED"];

export const canMoveEnquiry = (from: EnquiryStatus, to: EnquiryStatus) => ENQUIRY_TRANSITIONS[from].includes(to);
export const canMoveOffer = (from: OfferStatus, to: OfferStatus) => OFFER_TRANSITIONS[from].includes(to);
export const canMoveContract = (from: ContractStatus, to: ContractStatus) => CONTRACT_TRANSITIONS[from].includes(to);

// Offer buttons for this user now: the flow + permissions (+ the API's own flags: expired, submittedByMe, contract)
export function offerActions(
    o: { status: OfferStatus; expired: boolean; submittedByMe: boolean; hasContract: boolean },
    can: { edit: boolean; approve: boolean; create: boolean; fourEyes: boolean },
) {
    return {
        edit: can.edit && o.status === "DRAFT",
        submit: can.edit && canMoveOffer(o.status, "PENDING_APPROVAL") && !o.expired,
        approve: can.approve && o.status === "PENDING_APPROVAL" && !o.expired && !(can.fourEyes && o.submittedByMe),
        reject: can.approve && canMoveOffer(o.status, "REJECTED"),
        accept: can.edit && canMoveOffer(o.status, "ACCEPTED") && !o.expired,
        withdraw: can.edit && canMoveOffer(o.status, "WITHDRAWN"),
        expire: can.approve && canMoveOffer(o.status, "EXPIRED") && o.expired,
        contract: can.create && o.status === "ACCEPTED" && !o.hasContract,
    };
}
