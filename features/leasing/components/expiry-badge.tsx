/**
 * File: features/leasing/components/expiry-badge.tsx
 * Purpose: The contract's expiry badge ("Ends in 45 days", "Ended — not renewed", "Renewal signed", "Starts in 7 days")
 *          from the API's expiry info (tones.ts expiryBadge) — nothing when there is nothing to say.
 */
import Badge from "@/components/ui/badge";
import { expiryBadge } from "../tones";
import type { Expiry } from "../types";

export default function ExpiryBadge({ expiry }: { expiry: Expiry }) {
    const badge = expiryBadge(expiry);
    return badge && <Badge tone={badge.tone}>{badge.text}</Badge>;
}
