/**
 * File: app/(company)/leasing/parties/page.tsx
 * URL: /leasing/parties  (?role=owner = the owner section: parties named as owner / landlord on a contract · ?role=tenant)
 * Purpose: Owners & tenants of contracts (Leasing & Contracts module, leasing.view, Step 38b): tabs All / Owners /
 *          Tenants (filtered by the API), ID numbers masked by the API, "Add Party" (leasing.create).
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AddPartyButton from "@/features/leasing/components/add-party-button";
import PartiesTable from "@/features/leasing/components/parties-table";
import { getParties } from "@/features/leasing/data";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";
import { cn } from "@/lib/utils";

const TABS = [
    { role: undefined, label: "All" },
    { role: "owner", label: "Owners" },
    { role: "tenant", label: "Tenants" },
    { role: "agent", label: "Agents" },
] as const;

export default function PartiesPage({ searchParams }: PageProps<"/leasing/parties">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading owners and tenants…</p>}>
            <PartiesContent searchParams={searchParams} />
        </Suspense>
    );
}

async function PartiesContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    const params = await searchParams;
    const role = pickOne(params.role, z.enum(["owner", "tenant", "agent"]));
    const parties = await getParties({ role });

    return (
        <>
            <PageHeader
                title="Owners & Tenants"
                description={role === "owner" ? "Owners and landlords — their management agreements and leases" : "People and companies on leases and management agreements"}
                actions={userCan(user, "leasing.create") && <AddPartyButton />}
            />
            <nav aria-label="Party roles" className="mb-4 flex flex-wrap gap-2">
                {TABS.map((t) => {
                    const on = t.role === role;
                    return (
                        <Link
                            key={t.label}
                            href={t.role ? `/leasing/parties?role=${t.role}` : "/leasing/parties"}
                            aria-current={on ? "page" : undefined}
                            className={cn("inline-flex h-9 items-center rounded-full border px-4 text-small font-medium", on ? "border-primary-600 bg-primary-600 text-white" : "border-border bg-surface text-ink-2 hover:bg-bg")}
                        >
                            {t.label}
                        </Link>
                    );
                })}
            </nav>
            <PartiesTable data={parties} />
        </>
    );
}
