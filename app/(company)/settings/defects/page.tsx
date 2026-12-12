/**
 * File: app/(company)/settings/defects/page.tsx
 * URL: /settings/defects
 * Purpose: Settings → Defects (Maintenance module, Step 36 DLP tracking) — fix-by days per severity, default DLP length,
 *          joint inspection before "Rectified". Read-only until "Edit" (needs "settings.edit").
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Bug } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import DefectSettingsForm from "@/features/settings/components/defect-settings-form";
import { getSetting } from "@/features/settings/data";
import { hasModule } from "@/lib/permissions";

export default function DefectSettingsPage() {
    return (
        <>
            <PageHeader title="Defect Settings" description="How long contractors get to fix defects, and the default Defect Liability Period" />

            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <DefectSettings />
            </Suspense>
        </>
    );
}

async function DefectSettings() {
    // Module page: only when the company has Asset & Maintenance
    const user = await getCurrentUser();
    if (!hasModule(user, "maintenance")) {
        return <EmptyState icon={Bug} title="Module not enabled" description="Defect settings come with the Asset & Maintenance module." />;
    }

    const setting = await getSetting("defects");
    if (!setting) notFound();

    return <DefectSettingsForm initial={setting} canEdit={userCan(user, "settings.edit")} />;
}
