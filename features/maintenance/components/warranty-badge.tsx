/**
 * File: features/maintenance/components/warranty-badge.tsx
 * Purpose: Warranty cell: "Expired" (red), "Expires in X days" (amber, "soon"), otherwise the expiry date;
 *          "-" when there is no warranty date. State and days come from the API (asset-rules.ts) — no rule here.
 */
import Badge from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import type { WarrantyState } from "../types";

type WarrantyBadgeProps = { expiry?: string; days?: number; state: WarrantyState };

export default function WarrantyBadge({ expiry, days, state }: WarrantyBadgeProps) {
    if (state === "none" || !expiry) return <span className="text-ink-3">-</span>;

    return (
        <div>
            {state === "expired" && <Badge tone="danger">Expired</Badge>}
            {state === "soon" && <Badge tone="warning">{days === 0 ? "Expires today" : `Expires in ${days} day${days === 1 ? "" : "s"}`}</Badge>}
            <p className={state === "ok" ? "text-small text-ink-2" : "mt-1 text-caption text-ink-3"}>{formatDate(expiry)}</p>
        </div>
    );
}
