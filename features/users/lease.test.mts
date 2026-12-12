/**
 * File: features/users/lease.test.mts
 * Purpose: Tests of leaseSuggestion() with Node's built-in test runner (`npm test`): the lease box is offered only for a
 *          tenant's lease contract with both dates in order; ticked when the resident has no lease, unticked when it differs.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { leaseSuggestion } from "./lease.ts";

const contract = { isTenant: true, kind: "LEASE_CONTRACT", issueDate: "2026-01-01", expiryDate: "2027-01-01" };

test("fills an empty lease", () => {
    assert.equal(leaseSuggestion({ ...contract, leaseStart: null, leaseEnd: null }), "fill");
});

test("says when the dates differ or already match", () => {
    assert.equal(leaseSuggestion({ ...contract, leaseStart: "2025-01-01", leaseEnd: "2026-01-01" }), "differs");
    assert.equal(leaseSuggestion({ ...contract, leaseStart: "2026-01-01", leaseEnd: null }), "differs");
    assert.equal(leaseSuggestion({ ...contract, leaseStart: "2026-01-01", leaseEnd: "2027-01-01" }), "same");
});

test("offers nothing for owners, other kinds, missing or reversed dates", () => {
    assert.equal(leaseSuggestion({ ...contract, isTenant: false }), "none");
    assert.equal(leaseSuggestion({ ...contract, kind: "QID" }), "none");
    assert.equal(leaseSuggestion({ ...contract, expiryDate: "" }), "none");
    assert.equal(leaseSuggestion({ ...contract, issueDate: "2027-01-01", expiryDate: "2026-01-01" }), "none");
});
