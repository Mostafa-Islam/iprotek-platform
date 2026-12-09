/**
 * File: app/(company)/settings/import/page.tsx
 * URL: /settings/import (?entity=staff → that entity selected; ?job=<id> → continue a preview)
 * Purpose: Settings → Import (core): the bulk import wizard (download template → upload → review & import)
 *          and the import history. Each entity shows only with its module and its create permission
 *          (units.create, residents.create, staff.create, assets.create, vendors.create, spare-parts.create).
 */
import { Suspense } from "react";
import { FileSpreadsheet, History } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import SectionCard from "@/components/ui/section-card";
import ImportHistory from "@/features/import/components/import-history";
import ImportWizard from "@/features/import/components/import-wizard";
import { getCurrentUser } from "@/features/auth/data";
import { getImportEntities, getImportJob, getImportJobs } from "@/features/import/data";
import { IMPORT_ENTITY_INFO } from "@/features/import/entities";
import { IMPORT_ENTITY_KEYS, type ImportEntityKey } from "@/features/import/types";
import { hasModule } from "@/lib/permissions";

export default function ImportPage({ searchParams }: PageProps<"/settings/import">) {
    return (
        <>
            <PageHeader title="Import" description="Load your data from Excel: download a template, fill it in, upload it, review every row and import" />

            {/* Entities and history depend on the user's permissions → inside Suspense */}
            <Suspense fallback={<p className="text-ink-3">Loading import…</p>}>
                <ImportContent searchParams={searchParams} />
            </Suspense>
        </>
    );
}

// ?entity= must be one of the 6 keys
const asEntity = (value: unknown): ImportEntityKey | undefined =>
    typeof value === "string" && (IMPORT_ENTITY_KEYS as readonly string[]).includes(value) ? (value as ImportEntityKey) : undefined;

async function ImportContent({ searchParams }: Pick<PageProps<"/settings/import">, "searchParams">) {
    const params = await searchParams;
    const [all, jobs, user] = await Promise.all([getImportEntities(), getImportJobs(), getCurrentUser()]);
    // The API already lists only the entities with the create permission and the module in the subscription;
    // the same module check here keeps the page right if they ever differ
    const entities = all.filter((e) => hasModule(user, IMPORT_ENTITY_INFO[e.key].module));

    if (entities.length === 0) {
        return <EmptyState icon={FileSpreadsheet} title="Nothing to import" description="Your role can't add any of the data that can be imported." />;
    }

    // A preview to continue (from the history)
    const job = typeof params.job === "string" ? await getImportJob(params.job) : undefined;
    const entity = asEntity(params.entity);

    return (
        <div className="space-y-8">
            {/* key: a new ?entity / ?job starts the wizard fresh */}
            <ImportWizard key={`${entity ?? ""}-${job?.id ?? ""}`} entities={entities} initialEntity={entity} initialJob={job} />

            <SectionCard icon={History} title="Import history" description="The last 20 uploads">
                <ImportHistory data={jobs} />
            </SectionCard>
        </div>
    );
}
