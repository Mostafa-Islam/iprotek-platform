/**
 * File: app/(company)/settings/resident-app/page.tsx
 * URL: /settings/resident-app
 * Purpose: Settings → Resident App (core, Step 44): colour and icon of the installable app, notification settings.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import NotificationsSettingsForm from "@/features/settings/components/notifications-settings-form";
import ResidentAppCard from "@/features/settings/components/resident-app-card";
import { getAppLook, getSetting } from "@/features/settings/data";

export default function ResidentAppSettingsPage() {
    return (
        <>
            <PageHeader title="Resident App Settings" description="The app residents install on their phone" />
            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <Content />
            </Suspense>
        </>
    );
}

async function Content() {
    const [user, look, notifications, general] = await Promise.all([getCurrentUser(), getAppLook(), getSetting("notifications"), getSetting("general")]);
    if (!look || !notifications) notFound();
    const canEdit = userCan(user, "settings.edit");
    return (
        <div className="max-w-4xl space-y-6">
            <ResidentAppCard look={look} name={general?.value.companyDisplayName || user?.company?.name || ""} canEdit={canEdit} />
            <NotificationsSettingsForm initial={notifications} canEdit={canEdit} />
        </div>
    );
}
