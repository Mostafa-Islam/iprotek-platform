/**
 * File: features/reports/format.ts
 * Purpose: CORE (every module's reports; moved from features/maintenance/reports/ in Step 37c-1).
 *          Shows a report value by its type (client-safe, no Date "now" → no hydration mismatch):
 *          money "QAR 1,250.00", percent "85.5 %", hours "5.5 h" (or "7.6 days" from 48 h), number "1,234",
 *          date = time in the company time zone; null → "—".
 */
import { formatDateTime, formatMoney } from "@/lib/format";
import type { ReportCell, ValueType } from "./types";

// 1234567.5 → "1,234,567.5" (by hand: no locale-dependent output)
function grouped(n: number): string {
    const [whole, decimals] = String(Math.round(n * 100) / 100).split(".");
    return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (decimals ? `.${decimals}` : "");
}

export function formatValue(value: ReportCell, type: ValueType | undefined, tz: string): string {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "string") return type === "date" ? formatDateTime(value, tz) : value;
    switch (type) {
        case "money":
            return formatMoney(value);
        case "percent":
            return `${value} %`;
        case "hours":
            return value >= 48 ? `${Math.round((value / 24) * 10) / 10} days` : `${value} h`;
        default:
            return grouped(value);
    }
}
