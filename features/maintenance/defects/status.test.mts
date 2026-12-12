/**
 * File: features/maintenance/defects/status.test.mts
 * Purpose: Checks the front copy of the defect flow (same moves as the API), the override test of the Assess dialog
 *          and the date helpers of the dialogs (today in the company time zone, + days).
 *          Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDaysIso, canMoveDefect, DEFECT_TRANSITIONS, FINAL_DEFECT_STATUSES, isBackCharge, isOverride, todayIn } from "./status.ts";

test("same flow as the API: assess, send, inspect, rectify, verify / reopen, convert, finals", () => {
    assert.ok(canMoveDefect("REPORTED", "ELIGIBLE"));
    assert.ok(canMoveDefect("NOT_ELIGIBLE", "ELIGIBLE"));
    assert.ok(canMoveDefect("ELIGIBLE", "SENT"));
    assert.ok(!canMoveDefect("REPORTED", "SENT"));
    assert.ok(canMoveDefect("SENT", "RECTIFIED"));
    assert.ok(canMoveDefect("INSPECTED", "INSPECTED"));
    assert.ok(canMoveDefect("REOPENED", "NOT_ELIGIBLE"));
    assert.ok(canMoveDefect("RECTIFIED", "CLOSED"));
    assert.ok(canMoveDefect("RECTIFIED", "REOPENED"));
    assert.ok(!canMoveDefect("SENT", "CANCELLED"));
    for (const final of FINAL_DEFECT_STATUSES) assert.deepEqual(DEFECT_TRANSITIONS[final], []);
});

test("back-charge only from the contractor's statuses", () => {
    assert.ok(isBackCharge("SENT") && isBackCharge("INSPECTED") && isBackCharge("REOPENED"));
    assert.ok(!isBackCharge("NOT_ELIGIBLE"));
});

test("override = the decision differs from the rule, or a period the rule didn't match", () => {
    const covered = { eligible: true, matchingIds: ["p1"] };
    assert.equal(isOverride(covered, true, "p1"), false);
    assert.equal(isOverride(covered, true, "p2"), true);
    assert.equal(isOverride(covered, false, ""), true);
    const notCovered = { eligible: false, matchingIds: [] };
    assert.equal(isOverride(notCovered, false, ""), false);
    assert.equal(isOverride(notCovered, true, "p1"), true);
});

test("dates: today in the company time zone, + days across months", () => {
    // 22:30 UTC on 11 Dec = 01:30 on 12 Dec in Doha
    assert.equal(todayIn("Asia/Qatar", new Date("2026-12-11T22:30:00Z")), "2026-12-12");
    assert.equal(addDaysIso("2026-12-28", 7), "2027-01-04");
    assert.equal(addDaysIso("2028-02-28", 1), "2028-02-29");
});
