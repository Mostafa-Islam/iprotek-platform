/**
 * File: lib/url-filters.ts
 * Purpose: Reads list filters from the URL (links from the dashboard, e.g. /work-orders?status=OPEN,IN_PROGRESS&overdue=1).
 *          Every value is checked with a zod schema (the list's own allowed values); an unknown value is simply ignored —
 *          the page never fails with a 400. The pages pass the result to their data.ts → the API filters the rows with
 *          its own rule (overdue, due today… in the company time zone), so the list shows the dashboard's number.
 */
import type { z } from "zod";

type Raw = string | string[] | undefined;
const text = (raw: Raw) => (typeof raw === "string" ? raw : undefined);

// One value ("?due=today"): the value if the schema accepts it, else undefined
export function pickOne<T>(raw: Raw, schema: z.ZodType<T>): T | undefined {
    const value = text(raw);
    if (!value) return undefined;
    const parsed = schema.safeParse(value);
    return parsed.success ? parsed.data : undefined;
}

// Several values ("?status=OPEN,IN_PROGRESS"): the accepted ones (undefined when none is left)
export function pickList<T>(raw: Raw, schema: z.ZodType<T>): T[] | undefined {
    const value = text(raw);
    if (!value) return undefined;
    const list = value
        .split(",")
        .map((v) => schema.safeParse(v.trim()))
        .filter((p) => p.success)
        .map((p) => p.data as T);
    return list.length ? [...new Set(list)] : undefined;
}

// "?overdue=1" / "?overdue=true" → true
export const pickFlag = (raw: Raw) => text(raw) === "1" || text(raw) === "true";

// Filters → query string for the API ("" when empty); lists are comma-separated
export function apiQuery(filters: Record<string, string | string[] | boolean | undefined>): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
        if (value === undefined || value === false || value === "" || (Array.isArray(value) && !value.length)) continue;
        params.set(key, Array.isArray(value) ? value.join(",") : String(value));
    }
    return params.size ? `?${params}` : "";
}
