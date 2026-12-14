/**
 * File: features/leasing/components/contract-view-tabs.tsx
 * Purpose: Contracts page filters as links (the API filters, company time zone): kind (Leases · Management agreements ·
 *          All) and expiry (Ending ≤ 90 / 60 / 30 days · Ended — not renewed — THE expiry rule of the API). Server component.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";
import { EXPIRING_LABEL } from "../tones";
import { EXPIRING_FILTERS, type ContractKind, type ExpiringFilter } from "../types";

const KINDS: { kind?: ContractKind; label: string }[] = [
    { kind: "TENANT_LEASE", label: "Leases" },
    { kind: "MANAGEMENT", label: "Management agreements" },
    { label: "All" },
];

// "/contracts?kind=…&expiring=…" without empty values
const href = (kind?: ContractKind, expiring?: ExpiringFilter) => {
    const q = new URLSearchParams();
    if (kind) q.set("kind", kind);
    if (expiring) q.set("expiring", expiring);
    const s = q.toString();
    return s ? `/contracts?${s}` : "/contracts";
};

const chip = (on: boolean, warn = false) =>
    cn("inline-flex h-9 items-center rounded-full border px-4 text-small font-medium", on ? "border-primary-600 bg-primary-600 text-white" : warn ? "border-danger-line bg-surface text-danger-ink hover:bg-danger-soft" : "border-border bg-surface text-ink-2 hover:bg-bg");

export default function ContractViewTabs({ kind, expiring }: { kind?: ContractKind; expiring?: ExpiringFilter }) {
    return (
        <div className="mb-4 space-y-3">
            <nav aria-label="Contract kind" className="flex flex-wrap gap-2">
                {KINDS.map((k) => (
                    <Link key={k.label} href={href(k.kind, expiring)} aria-current={k.kind === kind ? "page" : undefined} className={chip(k.kind === kind)}>
                        {k.label}
                    </Link>
                ))}
            </nav>
            <nav aria-label="Expiry" className="flex flex-wrap items-center gap-2">
                {EXPIRING_FILTERS.map((e) => (
                    <Link key={e} href={href(kind, e === expiring ? undefined : e)} aria-current={e === expiring ? "page" : undefined} className={chip(e === expiring, e === "ended")}>
                        {EXPIRING_LABEL[e]}
                    </Link>
                ))}
            </nav>
        </div>
    );
}
