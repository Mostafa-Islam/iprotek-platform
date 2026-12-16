/**
 * File: app/(company)/settings/general/page.tsx
 * URL: /settings/general
 * Purpose: Settings → General — company display name, time zone, currency, date format, week start, and the logo (Step 41).
 *          View needs "settings.view" (403 → No access page); Save needs "settings.edit".
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import CompanyLogoCard from "@/features/settings/components/company-logo-card";
import GeneralSettingsForm from "@/features/settings/components/general-settings-form";
import { getSetting } from "@/features/settings/data";

export default function GeneralSettingsPage() {
    return (
        <>
            <PageHeader title="General Settings" description="Basic preferences for your company" />

            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <GeneralSettings />
            </Suspense>
        </>
    );
}

// Current values (defaults + saved) and whether this user may save
async function GeneralSettings() {
    const [setting, user] = await Promise.all([getSetting("general"), getCurrentUser()]);
    if (!setting) notFound();

    return (
        <div className="max-w-3xl space-y-6">
            <GeneralSettingsForm initial={setting} companyName={user?.company?.name ?? ""} canEdit={userCan(user, "settings.edit")} />
            <CompanyLogoCard canEdit={userCan(user, "settings.edit")} />
        </div>
    );
}
