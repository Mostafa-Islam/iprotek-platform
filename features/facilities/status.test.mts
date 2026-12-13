/**
 * File: features/facilities/status.test.mts
 * Purpose: Checks the front copy of the facility booking flow (same moves as the API) and which office buttons show.
 *          Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { BOOKING_TRANSITIONS, canMoveBooking, officeActions } from "./status.ts";

test("same flow as the API: approve / reject a request, outcome of a confirmed booking, finals", () => {
    assert.ok(canMoveBooking("REQUESTED", "CONFIRMED"));
    assert.ok(canMoveBooking("REQUESTED", "REJECTED"));
    assert.ok(canMoveBooking("CONFIRMED", "NO_SHOW"));
    assert.ok(!canMoveBooking("REQUESTED", "COMPLETED"));
    assert.ok(!canMoveBooking("CONFIRMED", "REJECTED"));
    for (const final of ["COMPLETED", "NO_SHOW", "CANCELLED", "REJECTED"] as const) assert.deepEqual(BOOKING_TRANSITIONS[final], []);
});

test("office buttons: approve only before the start, completed / no-show only after it", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    const future = "2026-12-14T15:00:00Z";
    const past = "2026-12-13T09:00:00Z";
    assert.deepEqual(officeActions({ status: "REQUESTED", startsAt: future }, now), { approve: true, reject: true, cancel: true, outcome: false });
    assert.deepEqual(officeActions({ status: "REQUESTED", startsAt: past }, now), { approve: false, reject: true, cancel: true, outcome: false });
    assert.deepEqual(officeActions({ status: "CONFIRMED", startsAt: past }, now), { approve: false, reject: false, cancel: true, outcome: true });
    assert.deepEqual(officeActions({ status: "CANCELLED", startsAt: past }, now), { approve: false, reject: false, cancel: false, outcome: false });
});
