/**
 * File: lib/demo-mode.test.mts
 * Purpose: Tests of the demo switch and the secure-cookie rule (Step 45).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { isDemoMode, secureCookies } from "./demo-mode.ts";

// Only the word "on" switches demo mode on
test("isDemoMode reads DEMO_MODE", () => {
    assert.equal(isDemoMode({ DEMO_MODE: "on" }), true);
    assert.equal(isDemoMode({ DEMO_MODE: "ON " }), true);
    assert.equal(isDemoMode({ DEMO_MODE: "off" }), false);
    assert.equal(isDemoMode({}), false);
});

// COOKIE_SECURE wins; without it, production = secure
test("secureCookies", () => {
    assert.equal(secureCookies({ NODE_ENV: "production" }), true);
    assert.equal(secureCookies({ NODE_ENV: "development" }), false);
    assert.equal(secureCookies({ NODE_ENV: "production", COOKIE_SECURE: "off" }), false);
    assert.equal(secureCookies({ NODE_ENV: "development", COOKIE_SECURE: "on" }), true);
});
