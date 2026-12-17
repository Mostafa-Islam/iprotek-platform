/**
 * File: app/(company)/settings/services/page.tsx
 * URL: /settings/services
 * Purpose: Settings → Resident Services (Step 43): the block for overdue rent (key "services"), the checklist of the move-in / move-out
 *          forms and the signed form by email (key "inspections"). Read-only until "Edit" (needs "settings.edit").
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ConciergeBell } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import InspectionsSettingsForm from "@/features/settings/components/inspections-settings-form";
import ServicesSettingsForm from "@/features/settings/components/services-settings-form";
import { getSetting } from "@/features/settings/data";
import { hasModule } from "@/lib/permissions";

export default function ServicesSettingsPage() {
    return (
        <>
            <PageHeader title="Resident Services Settings" description="Service requests and the move-in / move-out forms" />
            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <ServicesSettings />
            </Suspense>
        </>
    );
}

async function ServicesSettings() {
    // Module page: only when the company has Resident Services
    const user = await getCurrentUser();
    if (!hasModule(user, "services")) return <EmptyState icon={ConciergeBell} title="Module not enabled" description="These settings come with the Resident Services module." />;
    const [services, inspections] = await Promise.all([getSetting("services"), getSetting("inspections")]);
    if (!services || !inspections) notFound();
    const canEdit = userCan(user, "settings.edit");

    return (
        <div className="max-w-4xl space-y-6">
            <ServicesSettingsForm initial={services} canEdit={canEdit} hasLeasing={hasModule(user, "leasing")} />
            <InspectionsSettingsForm initial={inspections} canEdit={canEdit} />
        </div>
    );
}
