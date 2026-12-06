/**
 * File: features/maintenance/components/warranty-badge.tsx
 * Purpose: Warranty cell: "Expired" (red), "Expires in X days" (amber, ≤ 30 days),
 *          otherwise the expiry date; "-" when there is no warranty date.
 *          warrantyDays comes from data.ts (computed on the server).
 */
import Badge from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { warrantyState } from "../tones";

type WarrantyBadgeProps = { expiry?: string; days?: number };

export default function WarrantyBadge({ expiry, days }: WarrantyBadgeProps) {
    const state = warrantyState(days);
    if (state === "none" || !expiry) return <span className="text-ink-3">-</span>;

    return (
        <div>
            {state === "expired" && <Badge tone="danger">Expired</Badge>}
            {state === "soon" && <Badge tone="warning">{days === 0 ? "Expires today" : `Expires in ${days} day${days === 1 ? "" : "s"}`}</Badge>}
            <p className={state === "ok" ? "text-small text-ink-2" : "mt-1 text-caption text-ink-3"}>{formatDate(expiry)}</p>
        </div>
    );
}
