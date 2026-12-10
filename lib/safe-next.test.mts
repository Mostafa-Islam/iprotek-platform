/**
 * File: lib/safe-next.test.mts
 * Purpose: Tests of the "next after login" check (open-redirect protection), with Node's built-in test runner
 *          (no package): `npm test`. Node runs the TypeScript directly (type stripping): this file is .mts (an ES
 *          module without a package "type"), imports safe-next.ts with its extension and uses no path aliases.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "./safe-next.ts";

test("keeps same-site paths (with query and hash)", () => {
    assert.equal(safeNextPath("/a/AST-00003"), "/a/AST-00003");
    assert.equal(safeNextPath("/assets/123?tab=files"), "/assets/123?tab=files");
    assert.equal(safeNextPath("/work-orders?status=OPEN,IN_PROGRESS#top"), "/work-orders?status=OPEN,IN_PROGRESS#top");
    assert.equal(safeNextPath("/"), "/");
});

test("refuses other websites and protocol-relative links", () => {
    for (const bad of [
        "https://evil.com",
        "http://evil.com/a/AST-00001",
        "//evil.com",
        "///evil.com",
        "/\\evil.com",
        "\\\\evil.com",
        "/%2F%2Fevil.com",
        "/%2f%2fevil.com",
        "/%5Cevil.com",
        "%2F%2Fevil.com",
        "/%252F%252Fevil.com", // encoded twice
        "javascript:alert(1)",
        "data:text/html,hi",
        "evil.com",
        "a/AST-00001",
    ]) {
        assert.equal(safeNextPath(bad), null, bad);
    }
});

test("refuses spaces, tabs, new lines and control characters (browsers strip some of them)", () => {
    for (const bad of ["/\t/evil.com", "/\n/evil.com", " /a/AST-1", "/a/AST-1 ", "/a\u0000", "/%09/evil.com", "/%0A/x"]) {
        assert.equal(safeNextPath(bad), null, JSON.stringify(bad));
    }
});

test("refuses login, activation and API routes", () => {
    for (const bad of ["/login", "/login?next=/x", "/LOGIN", "/activate?token=abc", "/api/files/assets/1/2", "/api"]) {
        assert.equal(safeNextPath(bad), null, bad);
    }
    assert.equal(safeNextPath("/login-history"), "/login-history"); // only the exact page / its sub-paths
});

test("refuses non-strings, empty, broken encoding and very long values", () => {
    for (const bad of [undefined, null, 42, {}, "", "/%E0%A4%A", `/${"a".repeat(2048)}`]) {
        assert.equal(safeNextPath(bad), null, String(bad));
    }
});
