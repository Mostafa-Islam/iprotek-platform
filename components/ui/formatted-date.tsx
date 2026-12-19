"use client";
/**
 * File: components/ui/formatted-date.tsx
 * Purpose: Shows a date or date-time in the company time zone (lib/time-zone context).
 *          Usage: <FormattedDate value={row.createdAt} /> or <FormattedDate value={x} time />.
 *          A component (not a function) so table cells can use it without calling hooks themselves.
 */
import { useLocale } from "@/i18n/provider";
import { formatDateIn, formatDateTimeIn } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";

type FormattedDateProps = { value: string; time?: boolean };

export default function FormattedDate({ value, time = false }: FormattedDateProps) {
    const tz = useTimeZone();
    const locale = useLocale(); // "en" outside the resident app
    return <>{time ? formatDateTimeIn(locale, value, tz) : formatDateIn(locale, value, tz)}</>;
}
