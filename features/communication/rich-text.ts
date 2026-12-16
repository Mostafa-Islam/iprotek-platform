/**
 * File: features/communication/rich-text.ts
 * Purpose: The text format of announcements, newsletters and events (Step 42): typed text with three marks — **bold**, lines
 *          starting with "- " and [text](https://…) — NEVER HTML. parseRichText() gives plain data; components/rich-text.tsx draws it
 *          as React elements (React escapes every text), so nothing typed can become code.
 *          ⚠ COPY of the API's src/communication/rich-text.ts (emails) — change both; rich-text.test.mts checks the same cases.
 *          Also wrapSelection(): what the toolbar buttons do to the text.
 */
export type Inline = { type: "text"; text: string; bold: boolean } | { type: "link"; text: string; href: string; bold: boolean };
export type Block = { type: "paragraph"; lines: Inline[][] } | { type: "list"; items: Inline[][] };

// The address to use, or null = not a safe link (only https and mailto)
export function safeLink(url: string): string | null {
    // No spaces, control characters, quotes or < > anywhere
    if (/[\s\u0000-\u001f\u007f"'`<>\\]/.test(url)) return null;
    if (/^mailto:[^@?:/]+@[^@?:/]+$/i.test(url)) return url;
    if (!/^https:\/\//i.test(url)) return null;
    try {
        const parsed = new URL(url);
        // "https://bank.qa@evil.com" shows one site and opens another
        return parsed.protocol === "https:" && parsed.hostname && !parsed.username && !parsed.password ? url : null;
    } catch {
        return null;
    }
}

// One line → bold, links and text. Bold may hold links.
const MARKS = /\*\*([^*\n]+)\*\*|\[([^[\]\n]+)\]\(([^()\s]+)\)/g;

export function parseInline(line: string, bold = false): Inline[] {
    const out: Inline[] = [];
    const text = (value: string) => {
        if (value) out.push({ type: "text", text: value, bold });
    };
    let last = 0;
    for (const m of line.matchAll(MARKS)) {
        const href = m[3] ? safeLink(m[3]) : null;
        if (m[3] && !href) continue; // not a safe link: stays in the text as typed
        text(line.slice(last, m.index));
        if (href) out.push({ type: "link", text: m[2], href, bold });
        else out.push(...parseInline(m[1], true));
        last = m.index + m[0].length;
    }
    text(line.slice(last));
    return out;
}

export function parseRichText(body: string): Block[] {
    const blocks: Block[] = [];
    let open: Block | null = null; // the block the next line may join
    for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
        const line = raw.trim();
        if (!line) {
            open = null;
        } else if (line.startsWith("- ")) {
            if (open?.type !== "list") blocks.push((open = { type: "list", items: [] }));
            open.items.push(parseInline(line.slice(2).trim()));
        } else {
            if (open?.type !== "paragraph") blocks.push((open = { type: "paragraph", lines: [] }));
            open.lines.push(parseInline(line));
        }
    }
    return blocks;
}

// ---------- Toolbar ----------

// Puts the mark around the selected text → the new text and what is selected after it
export function wrapSelection(text: string, start: number, end: number, mark: "bold" | "list" | "link"): { text: string; start: number; end: number } {
    if (mark === "list") {
        // Every line of the selection gets "- " (lines that have it already stay)
        const from = text.lastIndexOf("\n", start - 1) + 1;
        const lines = (text.slice(from, end) || "item").split("\n").map((l) => (l.startsWith("- ") ? l : `- ${l}`));
        const next = lines.join("\n");
        return { text: text.slice(0, from) + next + text.slice(end), start: from, end: from + next.length };
    }
    const chosen = text.slice(start, end);
    const [open, inside, close] = mark === "bold" ? ["**", chosen || "bold text", "**"] : ["[", chosen || "link text", "](https://)"];
    return { text: text.slice(0, start) + open + inside + close + text.slice(end), start: start + open.length, end: start + open.length + inside.length };
}
