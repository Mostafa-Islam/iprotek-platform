/**
 * File: features/maintenance/appointments/window.test.mts
 * Purpose: Checks the visit-window helpers: the clash message, the form parts and text in the company time zone,
 *          the 15-minute steps.
 *          Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { addHours, clashText, isClash, timeOptions, windowParts, windowText } from "./window.ts";

test("recognises the API's clash 409 and keeps only the sentence", () => {
    const error = "Visit clash: Ahmed Ali already has a visit 14 Dec 2026, 09:30–10:30 (WO-000123, U-0402) — save anyway?";
    assert.ok(isClash(error));
    assert.ok(!isClash("The visit can't start in the past"));
    assert.ok(!isClash(null));
    assert.equal(clashText(error), "Ahmed Ali already has a visit 14 Dec 2026, 09:30–10:30 (WO-000123, U-0402)");
});

test("windows in the company time zone (Doha = UTC+3)", () => {
    const s = "2026-12-14T06:00:00.000Z";
    const e = "2026-12-14T08:30:00.000Z";
    assert.deepEqual(windowParts(s, e, "Asia/Qatar"), { date: "2026-12-14", start: "09:00", end: "11:30" });
    assert.equal(windowText(s, e, "Asia/Qatar"), "Mon 14 Dec 2026, 09:00–11:30");
    // 22:00 UTC is already the next day in Doha
    assert.equal(windowParts("2026-12-14T22:00:00.000Z", "2026-12-14T23:00:00.000Z", "Asia/Qatar").date, "2026-12-15");
    assert.equal(windowText(undefined, undefined, "Asia/Qatar"), "No time yet");
});

test("15-minute steps and the default end", () => {
    const options = timeOptions(9, 10);
    assert.deepEqual(options, ["09:00", "09:15", "09:30", "09:45", "10:00"]);
    assert.equal(addHours("09:00", 2), "11:00");
    assert.equal(addHours("23:00", 2), "23:45");
});
