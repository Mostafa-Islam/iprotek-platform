/**
 * File: features/facilities/slots.test.mts
 * Purpose: Checks the grid helpers: end-time choices from a cell, date shifts, 15-minute steps, opening-hours text.
 *          Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { endOptions, hoursText, shiftDate, timeSteps, weekdayOf, windowParts, windowText } from "./slots.ts";
import type { Cell } from "./types.ts";

const cell = (start: string, end: string, state: Cell["state"] = "free", left = 1): Cell => ({ start, end, state, left });

test("end options: consecutive free cells, up to the longest booking, at least the shortest", () => {
    const cells = [cell("18:00", "19:00"), cell("19:00", "20:00"), cell("20:00", "21:00"), cell("21:00", "22:00", "full", 0)];
    assert.deepEqual(endOptions(cells, 0, { minMinutes: 60, maxMinutes: 120 }), ["19:00", "20:00"]);
    assert.deepEqual(endOptions(cells, 1, { minMinutes: 60, maxMinutes: 240 }), ["20:00", "21:00"]); // stops at the full cell
    assert.deepEqual(endOptions(cells, 3, { minMinutes: 60, maxMinutes: 120 }), []); // starts on a full cell
});

test("end options: places left and gaps", () => {
    const shared = [cell("06:00", "06:30", "free", 3), cell("06:30", "07:00", "free", 1)];
    assert.deepEqual(endOptions(shared, 0, { minMinutes: 30, maxMinutes: 120 }, 2), ["06:30"]); // 2 people: only the first cell fits
    const gap = [cell("10:00", "11:00"), cell("12:00", "13:00")];
    assert.deepEqual(endOptions(gap, 0, { minMinutes: 60, maxMinutes: 180 }), ["11:00"]);
    const flexible = [cell("10:00", "10:30"), cell("10:30", "11:00"), cell("11:00", "11:30")];
    assert.deepEqual(endOptions(flexible, 0, { minMinutes: 60, maxMinutes: 90 }), ["11:00", "11:30"]); // shorter than 60 min left out
});

test("date shifts and weekdays", () => {
    assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
    assert.equal(shiftDate("2026-12-13", -7), "2026-12-06");
    assert.equal(weekdayOf("2026-12-13"), 0); // Sunday
});

test("15-minute steps for starts and ends", () => {
    assert.equal(timeSteps().length, 96);
    assert.equal(timeSteps()[1], "00:15");
    assert.equal(timeSteps(true).at(-1), "24:00");
});

test("opening hours text groups following days", () => {
    const day = { open: "06:00", close: "22:00" };
    assert.equal(hoursText([day, day, day, day, day, { open: "14:00", close: "22:00" }, null]), "Sun–Thu 06:00–22:00 · Fri 14:00–22:00 · Sat closed");
    assert.equal(hoursText([day, day, day, day, day, day, day]), "Sun–Sat 06:00–22:00");
});

test("booking windows in the company time zone (midnight end = 24:00)", () => {
    assert.equal(windowText("2026-12-14T15:00:00.000Z", "2026-12-14T17:00:00.000Z", "Asia/Qatar"), "Mon 14 Dec 2026, 18:00–20:00");
    assert.equal(windowText("2026-12-14T20:00:00.000Z", "2026-12-14T21:00:00.000Z", "Asia/Qatar"), "Mon 14 Dec 2026, 23:00–24:00");
    assert.deepEqual(windowParts("2026-12-14T20:00:00.000Z", "2026-12-14T21:00:00.000Z", "Asia/Qatar"), { date: "2026-12-14", start: "23:00", end: "24:00" });
});
