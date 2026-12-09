/**
 * File: app/(platform)/platform/page.tsx
 * URL: /platform
 * Purpose: Super Admin portal overview — companies (total / active / suspended), active logins, companies per
 *          module, and the latest companies; "Add Company" for Platform Owners.
 */
import { Suspense } from "react";
import { Blocks, Building, Ban, Users } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import SectionCard from "@/components/ui/section-card";
import StatCard from "@/components/ui/stat-card";
import { getPlatformUser, platformCan } from "@/features/auth/data";
import AddCompanyButton from "@/features/platform/components/add-company-button";
import CompaniesTable from "@/features/platform/components/companies-table";
import { getPlatformOverview } from "@/features/platform/data";

export default function PlatformOverviewPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading overview…</p>}>
            <Overview />
        </Suspense>
    );
}

async function Overview() {
    const [overview, user] = await Promise.all([getPlatformOverview(), getPlatformUser()]);
    if (!overview) return null;

    return (
        <>
            <PageHeader
                title={`Welcome, ${user?.name ?? "iProtek"}`}
                description="All companies on the iProtek platform: their status, modules and usage"
                actions={platformCan(user, "platform.companies.create") && <AddCompanyButton />}
            />

            {/* ---------- Stats ---------- */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={Building} label="Companies" value={overview.companies.total} caption={`${overview.companies.active} active`} tone="indigo" />
                <StatCard icon={Ban} label="Suspended" value={overview.companies.suspended} caption="Users can't log in" tone={overview.companies.suspended ? "danger" : "success"} />
                <StatCard icon={Users} label="Active logins" value={overview.activeUsers} caption="Across all companies" tone="teal" />
                {overview.modules.map((m) => (
                    <StatCard key={m.key} icon={Blocks} label={m.label} value={m.companies} caption="Companies with it today" tone="purple" />
                ))}
            </div>

            {/* ---------- Latest companies ---------- */}
            <SectionCard icon={Building} title="Latest companies" description="The 5 newest — see all under Companies">
                <div className="p-4">
                    <CompaniesTable data={overview.recent} compact />
                </div>
            </SectionCard>
        </>
    );
}
