/**
 * File: features/leasing/components/offer-view-tabs.tsx
 * Purpose: Quick views of the Offers page as links (?view=…): To approve · Open · Past "valid until" · All. The API
 *          filters (company time zone); "To approve" is first for approvers. Server component.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";
import { OFFER_VIEW_LABEL } from "../tones";
import type { OfferView } from "../types";

const TABS: (OfferView | undefined)[] = ["to-approve", "open", "expired", undefined];

export default function OfferViewTabs({ active }: { active?: OfferView }) {
    return (
        <nav aria-label="Quick views" className="mb-4 flex flex-wrap gap-2">
            {TABS.map((view) => {
                const on = view === active;
                return (
                    <Link
                        key={view ?? "all"}
                        href={view ? `/leasing/offers?view=${view}` : "/leasing/offers"}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                            "inline-flex h-9 items-center rounded-full border px-4 text-small font-medium",
                            on ? "border-primary-600 bg-primary-600 text-white" : "border-border bg-surface text-ink-2 hover:bg-bg"
                        )}
                    >
                        {view ? OFFER_VIEW_LABEL[view] : "All"}
                    </Link>
                );
            })}
        </nav>
    );
}
