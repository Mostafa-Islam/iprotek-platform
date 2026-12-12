/**
 * File: features/users/components/document-alert-badge.tsx
 * Purpose: "Documents: 1 expired" / "Documents: 2 expiring" badge for a resident (list row, detail header).
 *          The counts come from the API (newest expiry per kind, current residents only); nothing → no badge.
 */
import Badge from "@/components/ui/badge";
import type { DocumentSummary } from "../types";

export default function DocumentAlertBadge({ summary }: { summary?: DocumentSummary | null }) {
    if (!summary || (summary.expired === 0 && summary.expiring === 0)) return null;
    const parts = [summary.expired ? `${summary.expired} expired` : "", summary.expiring ? `${summary.expiring} expiring` : ""].filter(Boolean);
    return <Badge tone={summary.expired ? "danger" : "warning"}>Documents: {parts.join(", ")}</Badge>;
}
