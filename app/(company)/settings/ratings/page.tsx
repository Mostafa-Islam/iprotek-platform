/**
 * File: app/(company)/settings/ratings/page.tsx
 * URL: /settings/ratings
 * Purpose: Settings → Ratings (CORE, Step 43, key "ratings"): who gets an email when a resident gives 1 or 2 stars. Read-only until
 *          "Edit" (needs "settings.edit").
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getBuildings } from "@/features/locations/data";
import RatingsSettingsForm from "@/features/settings/components/ratings-settings-form";
import { getSetting } from "@/features/settings/data";

export default function RatingsSettingsPage() {
    return (
        <>
            <PageHeader title="Ratings Settings" description="What happens when a resident isn't happy" />
            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <RatingsSettings />
            </Suspense>
        </>
    );
}

async function RatingsSettings() {
    const user = await getCurrentUser();
    const [setting, buildings] = await Promise.all([getSetting("ratings"), userCan(user, "buildings.view") ? getBuildings() : []]);
    if (!setting) notFound();
    return (
        <div className="max-w-3xl">
            <RatingsSettingsForm initial={setting} buildings={buildings.map((b) => ({ id: b.id, name: b.name }))} canEdit={userCan(user, "settings.edit")} />
        </div>
    );
}
