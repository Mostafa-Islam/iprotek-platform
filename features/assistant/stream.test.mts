/**
 * File: features/assistant/stream.test.mts
 * Purpose: Chat events: complete ones only, pieces in any size, Arabic text, broken data is skipped. Run: npm test
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseEvents, readEvents } from "./stream.ts";

test("gives complete events and keeps the rest", () => {
    const { events, rest } = parseEvents('event: text\ndata: "Hel"\n\nevent: text\ndata: "lo');
    assert.deepEqual(events, [{ type: "text", data: "Hel" }]);
    assert.equal(rest, 'event: text\ndata: "lo');
});

test("skips broken data", () => {
    assert.deepEqual(parseEvents("event: text\ndata: {oops\n\nnothing\n\n").events, []);
});

test("reads a stream cut inside a character", async () => {
    const bytes = new TextEncoder().encode('event: text\ndata: "مرحبا"\n\nevent: done\ndata: {"ok":true}\n\n');
    const seen: unknown[] = [];
    const body = new ReadableStream<Uint8Array>({
        start(c) {
            for (let i = 0; i < bytes.length; i += 3) c.enqueue(bytes.slice(i, i + 3));
            c.close();
        },
    });
    await readEvents(body, (e) => seen.push(e.data));
    assert.deepEqual(seen, ["مرحبا", { ok: true }]);
});
