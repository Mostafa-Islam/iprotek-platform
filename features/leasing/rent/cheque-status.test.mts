/**
 * File: features/leasing/rent/cheque-status.test.mts
 * Purpose: Unit tests of the cheque flow copy (Step 39): the same moves as the API's cheque-status.spec.ts, and the buttons
 *          shown (needs rent.edit, a schedule to deposit, never deposit a cheque that must go back). Run: npm test
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { canMoveCheque, CHEQUE_STATUSES, chequeActions } from "./cheque-status.ts";

const on = (a: ReturnType<typeof chequeActions>) => Object.entries(a).filter(([, v]) => v).map(([k]) => k);

test("allows the same moves as the API", () => {
    const allowed = CHEQUE_STATUSES.flatMap((from) => CHEQUE_STATUSES.filter((to) => canMoveCheque(from, to)).map((to) => `${from}>${to}`));
    assert.deepEqual(allowed, ["RECEIVED>DEPOSITED", "RECEIVED>RETURNED_TO_TENANT", "RECEIVED>CANCELLED", "DEPOSITED>CLEARED", "DEPOSITED>BOUNCED", "CLEARED>BOUNCED", "BOUNCED>REPLACED"]);
});

test("shows the buttons of each state", () => {
    assert.deepEqual(on(chequeActions({ status: "RECEIVED", scheduled: true }, true)), ["deposit", "return", "cancel"]);
    assert.deepEqual(on(chequeActions({ status: "DEPOSITED", scheduled: true }, true)), ["clear", "bounce"]);
    assert.deepEqual(on(chequeActions({ status: "CLEARED", scheduled: true }, true)), ["bounce"]);
    assert.deepEqual(on(chequeActions({ status: "BOUNCED", scheduled: true }, true)), ["replace"]);
    assert.deepEqual(on(chequeActions({ status: "CANCELLED", scheduled: true }, true)), []);
});

test("no deposit before the activation or when it must go back; nothing without rent.edit", () => {
    assert.deepEqual(on(chequeActions({ status: "RECEIVED", scheduled: false }, true)), ["return", "cancel"]);
    assert.deepEqual(on(chequeActions({ status: "RECEIVED", scheduled: true, returnReason: "Installment 4 is already paid" }, true)), ["return", "cancel"]);
    assert.deepEqual(on(chequeActions({ status: "RECEIVED", scheduled: true }, false)), []);
});
