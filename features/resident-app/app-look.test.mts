/**
 * File: features/resident-app/app-look.test.mts
 * Purpose: Readable colours only. Run: npm test
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { contrastWithWhite, DEFAULT_COLOR, isReadable, shades } from "./app-look.ts";

test("knows which colours carry white text", () => {
    assert.equal(Math.round(contrastWithWhite("#000000")), 21);
    assert.equal(Math.round(contrastWithWhite("#FFFFFF")), 1);
    assert.equal(isReadable(DEFAULT_COLOR), true);
    assert.equal(isReadable("#FFD700"), false);
});

test("falls back to our own colours for none, a light or a broken one", () => {
    for (const c of [null, undefined, "#FFD700", "red", "#12345"]) assert.deepEqual(shades(c), {});
    assert.equal(shades("#8A1538")["--color-primary-600"], "#8A1538");
});
