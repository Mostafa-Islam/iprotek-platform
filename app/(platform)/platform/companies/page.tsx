/**
 * File: app/(platform)/platform/companies/page.tsx
 * URL: /platform/companies (?visit=ended after a support visit ended by itself)
 * Purpose: Super Admin portal — all companies with search, status and module filters; "Add Company"
 *          (platform.companies.create) creates the company, its default roles and the first admin's link.
 */
import { Suspense } from "react";
import { Info } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { getPlatformUser, platformCan } from "@/features/auth/data";
import AddCompanyButton from "@/features/platform/components/add-company-button";
import CompaniesTable from "@/features/platform/components/companies-table";
import { getCompanies } from "@/features/platform/data";

export default function PlatformCompaniesPage({ searchParams }: PageProps<"/platform/companies">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading companies…</p>}>
            <CompaniesContent searchParams={searchParams} />
        </Suspense>
    );
}

async function CompaniesContent({ searchParams }: Pick<PageProps<"/platform/companies">, "searchParams">) {
    const [params, companies, user] = await Promise.all([searchParams, getCompanies(), getPlatformUser()]);

    return (
        <>
            <PageHeader
                title="Companies"
                description="Every customer on the platform — open one to see its modules, usage, admins and support visits"
                actions={platformCan(user, "platform.companies.create") && <AddCompanyButton />}
            />

            {/* The support token was refused (visit ended or its hour is over) */}
            {params.visit === "ended" && (
                <p role="status" className="mb-4 flex items-center gap-2 rounded-control border border-indigo-soft bg-indigo-soft px-4 py-3 text-small font-medium text-indigo">
                    <Info className="size-4" />
                    Your support visit has ended. Open the company again to start a new one.
                </p>
            )}

            <CompaniesTable data={companies} />
        </>
    );
}
