/**
 * File: app/(company)/settings/work-orders/page.tsx
 * URL: /settings/work-orders
 * Purpose: Settings → Work Orders (Maintenance module) — field requirements and toggles.
 *          Read-only until "Edit" (needs "settings.edit"). Used by Work Orders in Step 21.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Wrench } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import WorkOrderSettingsForm from "@/features/settings/components/work-order-settings-form";
import { getSetting } from "@/features/settings/data";
import { mockSession } from "@/lib/mock-session";
import { hasModule } from "@/lib/permissions";

export default function WorkOrderSettingsPage() {
    return (
        <>
            <PageHeader title="Work Order Settings" description="Which fields a work order needs, and what happens automatically" />

            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <WorkOrderSettings />
            </Suspense>
        </>
    );
}

async function WorkOrderSettings() {
    // Module page: only when the company has Asset & Maintenance
    if (!hasModule(mockSession, "maintenance")) {
        return <EmptyState icon={Wrench} title="Module not enabled" description="Work order settings come with the Asset & Maintenance module." />;
    }

    const [setting, user] = await Promise.all([getSetting("work-orders"), getCurrentUser()]);
    if (!setting) notFound();

    return <WorkOrderSettingsForm initial={setting} canEdit={userCan(user, "settings.edit")} />;
}
