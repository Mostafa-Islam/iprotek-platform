/**
 * File: features/leasing/owner-billing/components/owner-statement-tabs.tsx
 * Purpose: The two views of /owner-statements as links (Step 41): Statements · Monthly reports (?view=reports&month=). Server component.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";

const VIEWS = [
    { key: "statements", label: "Statements", href: "/owner-statements" },
    { key: "reports", label: "Monthly reports", href: "/owner-statements?view=reports" },
] as const;

export default function OwnerStatementTabs({ view }: { view: (typeof VIEWS)[number]["key"] }) {
    return (
        <nav aria-label="Owner statements" className="mb-5 flex gap-2 border-b border-border">
            {VIEWS.map((v) => (
                <Link
                    key={v.key}
                    href={v.href}
                    aria-current={v.key === view ? "page" : undefined}
                    className={cn("-mb-px border-b-2 px-4 pb-3 font-medium whitespace-nowrap", v.key === view ? "border-primary-600 text-primary-600" : "border-transparent text-ink-2 hover:text-ink")}
                >
                    {v.label}
                </Link>
            ))}
        </nav>
    );
}
