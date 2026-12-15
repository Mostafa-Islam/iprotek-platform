/**
 * File: features/leasing/owner-billing/status.test.mts
 * Purpose: Checks the front copies of the owner invoice and commission flows (Step 40: the same moves as the API's
 *          owner-invoice-status.ts / commission-status.ts) and which buttons show. Run: npm test
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { canMoveCommission, COMMISSION_STATUSES, commissionActions } from "./commission-status.ts";
import { canMoveInvoice, INVOICE_STATUSES, invoiceActions } from "./invoice-status.ts";

const on = (a: Record<string, boolean>) => Object.entries(a).filter(([, v]) => v).map(([k]) => k);
const all = { create: true, edit: true, approve: true };

test("same flows as the API", () => {
    const invoice = INVOICE_STATUSES.flatMap((from) => INVOICE_STATUSES.filter((to) => canMoveInvoice(from, to)).map((to) => `${from}>${to}`));
    assert.deepEqual(invoice, ["DRAFT>ISSUED", "DRAFT>CANCELLED", "ISSUED>PART_PAID", "ISSUED>PAID", "ISSUED>VOID", "PART_PAID>ISSUED", "PART_PAID>PAID", "PAID>ISSUED", "PAID>PART_PAID"]);
    const commission = COMMISSION_STATUSES.flatMap((from) => COMMISSION_STATUSES.filter((to) => canMoveCommission(from, to)).map((to) => `${from}>${to}`));
    assert.deepEqual(commission, ["DUE>APPROVED", "DUE>CANCELLED", "APPROVED>PAID", "APPROVED>CANCELLED"]);
});

test("invoice buttons of each state", () => {
    const i = { paid: 0, balance: 1800, remitted: false };
    assert.deepEqual(on(invoiceActions({ ...i, status: "DRAFT" }, all)), ["edit", "issue", "cancel"]);
    assert.deepEqual(on(invoiceActions({ ...i, status: "ISSUED" }, all)), ["pay", "void"]);
    assert.deepEqual(on(invoiceActions({ status: "PART_PAID", paid: 800, balance: 1000, remitted: false }, all)), ["pay"]);
    assert.deepEqual(on(invoiceActions({ status: "PAID", paid: 1800, balance: 0, remitted: true }, all)), []);
    assert.deepEqual(on(invoiceActions({ status: "PAID", paid: 0, balance: 0, remitted: false }, all)), ["void"]); // nothing was collected
    assert.deepEqual(on(invoiceActions({ ...i, status: "VOID", balance: 0 }, all)), []);
});

test("issue and void need owner-billing.approve", () => {
    const i = { paid: 0, balance: 1800, remitted: false };
    const clerk = { create: true, edit: true, approve: false };
    assert.deepEqual(on(invoiceActions({ ...i, status: "DRAFT" }, clerk)), ["edit", "cancel"]);
    assert.deepEqual(on(invoiceActions({ ...i, status: "ISSUED" }, clerk)), ["pay"]);
});

test("commission buttons; one on an owner invoice can't be cancelled", () => {
    assert.deepEqual(on(commissionActions({ status: "DUE", billed: false }, all)), ["approve", "cancel"]);
    assert.deepEqual(on(commissionActions({ status: "APPROVED", billed: true }, all)), ["pay"]);
    assert.deepEqual(on(commissionActions({ status: "APPROVED", billed: false }, { edit: true, approve: false })), ["pay"]);
    assert.deepEqual(on(commissionActions({ status: "PAID", billed: false }, all)), []);
});
