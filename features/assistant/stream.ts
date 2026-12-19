/**
 * File: features/assistant/stream.ts
 * Purpose: Reads the server-sent events of a chat answer (Step 44, client-safe, pure apart from the reader; tested in stream.test.mts):
 *          parseEvents() takes the text that arrived so far and gives the complete events and the rest.
 */
export type StreamEvent = { type: string; data: unknown };

export function parseEvents(buffer: string): { events: StreamEvent[]; rest: string } {
    const blocks = buffer.split("\n\n");
    const rest = blocks.pop() ?? "";
    const events = blocks.flatMap((block) => {
        const type = /^event: (.+)$/m.exec(block)?.[1];
        const data = /^data: (.*)$/m.exec(block)?.[1];
        if (!type || data === undefined) return [];
        try {
            return [{ type, data: JSON.parse(data) as unknown }];
        } catch {
            return [];
        }
    });
    return { events, rest };
}

export async function readEvents(body: ReadableStream<Uint8Array>, onEvent: (event: StreamEvent) => void) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const { events, rest } = parseEvents(buffer);
        buffer = rest;
        events.forEach(onEvent);
        if (done) return;
    }
}
