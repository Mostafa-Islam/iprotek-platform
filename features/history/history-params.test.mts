/**
 * File: features/history/history-params.test.mts
 * Purpose: Tests of the History tab helpers with Node's built-in test runner (`npm test`): URL params (bad values
 *          ignored, a broken or too long period → the default), the API query, and the months of the timeline
 *          (company time zone: an event at 22:00 UTC on 30 Nov is already December in Qatar).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { groupByMonth, historyApiQuery, periodStart, readHistoryFilters } from "./params.ts";
import type { HistoryEvent } from "./types.ts";

test("reads valid filters from the URL", () => {
    assert.deepEqual(readHistoryFilters({ hfrom: "2026-01-01", hto: "2026-06-30", htype: "ppm", hstatus: "OPEN" }), {
        from: "2026-01-01",
        to: "2026-06-30",
        type: "ppm",
        status: "OPEN",
    });
});

test("ignores bad values instead of failing", () => {
    assert.deepEqual(readHistoryFilters({ hfrom: "yesterday", hto: "2026-13-45", htype: "invoice", hstatus: "open; drop" }), {});
    assert.deepEqual(readHistoryFilters({ hfrom: ["2026-01-01", "2026-02-01"] }), {});
});

test("a period ending before it starts, or longer than 5 years, falls back to the default", () => {
    assert.deepEqual(readHistoryFilters({ hfrom: "2026-06-01", hto: "2026-01-01" }), {});
    assert.deepEqual(readHistoryFilters({ hfrom: "2021-12-10", hto: "2026-12-10" }), {});
    assert.deepEqual(readHistoryFilters({ hfrom: "2021-12-11", hto: "2026-12-10" }), { from: "2021-12-11", to: "2026-12-10" });
    assert.equal(periodStart("2026-12-10", 1), "2025-12-11");
});

test("builds the API query of the same filters", () => {
    assert.equal(historyApiQuery({}), "");
    assert.equal(historyApiQuery({ from: "2026-01-01", type: "resident", status: "OPEN" }), "?from=2026-01-01&types=resident&status=OPEN");
});

test("groups events by month in the company time zone, newest month first", () => {
    const ev = (id: string, at: string): HistoryEvent => ({ id, type: "change", kind: "update", at, title: id });
    const months = groupByMonth([ev("a", "2026-12-05T08:00:00.000Z"), ev("b", "2026-11-30T22:00:00.000Z"), ev("c", "2026-11-30T20:00:00.000Z")], "Asia/Qatar");
    assert.deepEqual(
        months.map((m) => [m.label, m.events.map((e) => e.id)]),
        [
            ["December 2026", ["a", "b"]],
            ["November 2026", ["c"]],
        ],
    );
});
