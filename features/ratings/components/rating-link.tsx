/**
 * File: features/ratings/components/rating-link.tsx
 * Purpose: "★ 4.3 (12)" in the staff and vendor lists (Step 43): opens their ratings. No rating yet → "—".
 */
import Link from "next/link";
import { StarAverage } from "@/components/ui/star-rating";
import type { Average } from "../types";

export default function RatingLink({ rating, by }: { rating?: Average; by: "staffId" | "vendorId" }) {
    if (!rating) return <span className="text-ink-3">—</span>;
    return (
        <Link href={`/ratings?${by}=${rating.id}`} title={`${rating.low} low rating(s)`} className="hover:underline">
            <StarAverage average={rating.average} count={rating.count} />
        </Link>
    );
}
