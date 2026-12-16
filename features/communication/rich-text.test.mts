/**
 * File: features/communication/rich-text.test.mts
 * Purpose: Checks the front copy of the text format (same cases as the API's rich-text.spec.ts): typed HTML stays text, only https /
 *          mailto become links; and the toolbar helper.
 *          Run: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseInline, parseRichText, safeLink, wrapSelection } from "./rich-text.ts";

test("safeLink: https and mailto only", () => {
    assert.equal(safeLink("https://ims.qa/pool?x=1&y=2"), "https://ims.qa/pool?x=1&y=2");
    assert.equal(safeLink("mailto:help@ims.qa"), "mailto:help@ims.qa");
    for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", " javascript:alert(1)", "java\tscript:alert(1)", "data:text/html,<script>", "http://ims.qa", "//ims.qa", "/settings", "https://", "https://bank.qa@evil.com", 'https://ims.qa/"onclick="x', "mailto:a@b.qa?bcc=c@d.qa"]) {
        assert.equal(safeLink(bad), null, bad);
    }
});

test("a typed <script> and a javascript: link are only text", () => {
    assert.deepEqual(parseInline("<script>alert(1)</script>"), [{ type: "text", text: "<script>alert(1)</script>", bold: false }]);
    assert.deepEqual(parseInline("[click](javascript:alert)"), [{ type: "text", text: "[click](javascript:alert)", bold: false }]);
});

test("bold, lists, links and line breaks", () => {
    assert.deepEqual(parseRichText("Hello **all**\nsecond\n\n- one\n- [two](https://ims.qa)"), [
        { type: "paragraph", lines: [[{ type: "text", text: "Hello ", bold: false }, { type: "text", text: "all", bold: true }], [{ type: "text", text: "second", bold: false }]] },
        { type: "list", items: [[{ type: "text", text: "one", bold: false }], [{ type: "link", text: "two", href: "https://ims.qa", bold: false }]] },
    ]);
});

test("toolbar: marks go around the selection", () => {
    assert.deepEqual(wrapSelection("pool open", 0, 4, "bold"), { text: "**pool** open", start: 2, end: 6 });
    assert.equal(wrapSelection("", 0, 0, "bold").text, "**bold text**");
    assert.equal(wrapSelection("see site", 4, 8, "link").text, "see [site](https://)");
    assert.equal(wrapSelection("intro\none\ntwo", 7, 13, "list").text, "intro\n- one\n- two");
    assert.equal(wrapSelection("- one", 0, 5, "list").text, "- one"); // already a list
});
