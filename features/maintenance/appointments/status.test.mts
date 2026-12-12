/**
 * File: features/maintenance/appointments/status.test.mts
 * Purpose: Checks the front copy of the appointment flow (same moves as the API) and the work order's start warning.
 *          Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { APPOINTMENT_TRANSITIONS, canMoveAppointment, startWarning } from "./status.ts";

test("same flow as the API: booking, reschedule, resident change, outcomes, finals", () => {
    assert.ok(canMoveAppointment("TO_BOOK", "PROPOSED"));
    assert.ok(canMoveAppointment("TO_BOOK", "CONFIRMED"));
    assert.ok(canMoveAppointment("CONFIRMED", "PROPOSED"));
    assert.ok(canMoveAppointment("PROPOSED", "TO_BOOK"));
    assert.ok(!canMoveAppointment("TO_BOOK", "DONE"));
    assert.ok(!canMoveAppointment("TO_BOOK", "NO_ACCESS"));
    for (const final of ["DONE", "NO_ACCESS", "CANCELLED"] as const) assert.deepEqual(APPOINTMENT_TRANSITIONS[final], []);
});

test("start warning: only when the visit isn't confirmed", () => {
    assert.equal(startWarning(null), null);
    assert.equal(startWarning({ status: "CONFIRMED" }), null);
    assert.match(startWarning({ status: "TO_BOOK" }) ?? "", /No visit time/);
    assert.match(startWarning({ status: "PROPOSED" }) ?? "", /isn't confirmed/);
});
