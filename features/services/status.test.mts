/**
 * File: features/services/status.test.mts
 * Purpose: Checks the front copy of the service request flow, the buttons per user, and "worse than at the move-in". Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { isWorse, REQUEST_TRANSITIONS, requestSteps } from "./status.ts";

const office = { edit: true, approve: true };
const technician = { edit: true, approve: false };
const r = (status: keyof typeof REQUEST_TRANSITIONS, price: number | null = 50, charged = false) => ({ status, price, charged });

test("same flow as the API: finals stay final", () => {
    for (const final of ["DONE", "REJECTED", "CANCELLED"] as const) assert.deepEqual(REQUEST_TRANSITIONS[final], []);
    assert.deepEqual(REQUEST_TRANSITIONS.SCHEDULED, ["SCHEDULED", "IN_PROGRESS", "CANCELLED"]);
});

test("the office decides, assigns and cancels; a technician only starts and finishes", () => {
    assert.deepEqual(requestSteps(r("REQUESTED"), office), ["approve", "reject", "cancel"]);
    assert.deepEqual(requestSteps(r("APPROVED"), office), ["assign", "cancel"]);
    assert.deepEqual(requestSteps(r("SCHEDULED"), office), ["assign", "start", "cancel"]);
    assert.deepEqual(requestSteps(r("SCHEDULED"), technician), ["start"]);
    assert.deepEqual(requestSteps(r("IN_PROGRESS"), technician), ["done"]);
    assert.deepEqual(requestSteps(r("REQUESTED"), technician), []);
});

test("only a finished paid request can be charged, and back", () => {
    assert.deepEqual(requestSteps(r("DONE"), office), ["charge"]);
    assert.deepEqual(requestSteps(r("DONE", 50, true), office), ["uncharge"]);
    assert.deepEqual(requestSteps(r("DONE", null), office), []);
});

test("worse than at the move-in", () => {
    assert.ok(isWorse("GOOD", "FAIR"));
    assert.ok(!isWorse("FAIR", "GOOD"));
    assert.ok(!isWorse(null, "DAMAGED"));
    assert.ok(!isWorse("DAMAGED", "DAMAGED"));
});
