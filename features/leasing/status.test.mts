/**
 * File: features/leasing/status.test.mts
 * Purpose: Checks the front copy of the 3 leasing flows (same moves as the API's leasing-status.ts) and which offer /
 *          contract buttons show (flow + permissions + the API's flags). Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTRACT_TRANSITIONS, canMoveContract, canMoveEnquiry, canMoveOffer, contractActions, OFFER_TRANSITIONS, offerActions } from "./status.ts";

test("same flows as the API", () => {
    assert.ok(canMoveEnquiry("NEW", "VIEWING"));
    assert.ok(canMoveEnquiry("OFFERED", "VIEWING"));
    assert.ok(!canMoveEnquiry("NEW", "WON"));
    assert.ok(canMoveOffer("DRAFT", "PENDING_APPROVAL"));
    assert.ok(!canMoveOffer("PENDING_APPROVAL", "ACCEPTED")); // approve first
    assert.ok(!canMoveOffer("ACCEPTED", "EXPIRED"));
    assert.ok(canMoveContract("SIGNED", "ACTIVE"));
    assert.ok(!canMoveContract("DRAFT", "ACTIVE"));
    assert.ok(!canMoveContract("ACTIVE", "CANCELLED"));
    for (const s of ["REJECTED", "CONTRACTED", "WITHDRAWN", "EXPIRED"] as const) assert.deepEqual(OFFER_TRANSITIONS[s], []);
    for (const s of ["RENEWED", "TERMINATED", "EXPIRED", "CANCELLED"] as const) assert.deepEqual(CONTRACT_TRANSITIONS[s], []);
});

const all = { edit: true, approve: true, create: true, fourEyes: true };
const offer = { status: "PENDING_APPROVAL" as const, expired: false, submittedByMe: false, hasContract: false };

test("approve-level buttons need leasing.approve; four-eyes hides Approve for the submitter", () => {
    assert.equal(offerActions(offer, all).approve, true);
    assert.equal(offerActions(offer, { ...all, approve: false }).approve, false);
    assert.equal(offerActions(offer, { ...all, approve: false }).reject, false);
    assert.equal(offerActions({ ...offer, submittedByMe: true }, all).approve, false);
    assert.equal(offerActions({ ...offer, submittedByMe: true }, { ...all, fourEyes: false }).approve, true);
});

test("an expired offer can only be marked expired or withdrawn; an accepted one becomes a contract once", () => {
    const expired = offerActions({ ...offer, status: "APPROVED", expired: true }, all);
    assert.deepEqual([expired.accept, expired.expire, expired.withdraw], [false, true, true]);
    assert.equal(offerActions({ ...offer, status: "ACCEPTED" }, all).contract, true);
    assert.equal(offerActions({ ...offer, status: "ACCEPTED", hasContract: true }, all).contract, false);
    assert.equal(offerActions({ ...offer, status: "DRAFT" }, all).edit, true);
    assert.equal(offerActions({ ...offer, status: "APPROVED" }, all).edit, false);
});

const everyone = { edit: true, approve: true, create: true, delete: true };
const activeLease = { status: "ACTIVE" as const, expiryState: "expiring", noticeGiven: false, fromOffer: false };

test("contract buttons: approve-level actions need leasing.approve", () => {
    const full = contractActions(activeLease, everyone);
    assert.deepEqual([full.notice, full.renew, full.terminate, full.expire, full.cancel], [true, true, true, false, false]);
    const noApprove = contractActions(activeLease, { ...everyone, approve: false });
    assert.deepEqual([noApprove.notice, noApprove.terminate, noApprove.activate], [false, false, false]);
    assert.equal(contractActions({ ...activeLease, status: "SIGNED" }, everyone).activate, true);
    assert.equal(contractActions({ ...activeLease, status: "SIGNED" }, { ...everyone, approve: false }).activate, false);
});

test("close as expired only when the API says ended; an open renewal holds notice / end; delete only drafts not from an offer", () => {
    assert.equal(contractActions({ ...activeLease, expiryState: "ended" }, everyone).expire, true);
    const renewing = contractActions({ ...activeLease, renewalStatus: "SIGNED" }, everyone);
    assert.deepEqual([renewing.notice, renewing.terminate, renewing.renew], [false, false, false]);
    assert.equal(contractActions({ ...activeLease, noticeGiven: true }, everyone).renew, false);
    assert.equal(contractActions({ ...activeLease, status: "DRAFT" }, everyone).delete, true);
    assert.equal(contractActions({ ...activeLease, status: "DRAFT", fromOffer: true }, everyone).delete, false);
    assert.equal(contractActions({ ...activeLease, status: "TERMINATED" }, everyone).edit, false);
});
