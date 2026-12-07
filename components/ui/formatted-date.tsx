"use client";
/**
 * File: components/ui/formatted-date.tsx
 * Purpose: Shows a date or date-time in the company time zone (lib/time-zone context).
 *          Usage: <FormattedDate value={row.createdAt} /> or <FormattedDate value={x} time />.
 *          A component (not a function) so table cells can use it without calling hooks themselves.
 */
import { formatDate, formatDateTime } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";

type FormattedDateProps = { value: string; time?: boolean };

export default function FormattedDate({ value, time = false }: FormattedDateProps) {
    const tz = useTimeZone();
    return <>{time ? formatDateTime(value, tz) : formatDate(value, tz)}</>;
}
