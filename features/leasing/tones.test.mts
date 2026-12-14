/**
 * File: features/leasing/tones.test.mts
 * Purpose: Checks the expiry badge: it only maps the API's expiry info (state / band / days) to a colour and a text —
 *          no date maths on the front end. Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { expiryBadge } from "./tones.ts";

test("badges follow the API's expiry state", () => {
    assert.deepEqual(expiryBadge({ state: "not-started", startsIn: 7 }), { tone: "primary", text: "Starts in 7 days" });
    assert.deepEqual(expiryBadge({ state: "not-started", startsIn: 0 }), { tone: "primary", text: "Starts today — activate it" });
    assert.deepEqual(expiryBadge({ state: "expiring", daysLeft: 45, band: 60 }), { tone: "warning", text: "Ends in 45 days" });
    assert.deepEqual(expiryBadge({ state: "expiring", daysLeft: 12, band: 30 }), { tone: "danger", text: "Ends in 12 days" });
    assert.deepEqual(expiryBadge({ state: "expiring", daysLeft: 0, band: 30 }), { tone: "danger", text: "Ends today" });
    assert.deepEqual(expiryBadge({ state: "ended", daysLeft: -3 }), { tone: "danger", text: "Ended — not renewed" });
    assert.deepEqual(expiryBadge({ state: "renewal-signed", daysLeft: 20 }), { tone: "teal", text: "Renewal signed" });
    assert.equal(expiryBadge({ state: "active", daysLeft: 200 }), null);
    assert.equal(expiryBadge({ state: "none" }), null);
});
