/**
 * File: app/(company)/notification-settings/page.tsx
 * URL: /notification-settings
 * Purpose: My notification choices and push devices (Step 44). The app language is on /more.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/page-header";
import NotificationSettings from "@/features/notifications/components/notification-settings";
import { getNotificationSettings } from "@/features/notifications/data";
import { getT } from "@/i18n/server";

export default function NotificationSettingsPage() {
    return (
        <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-border" />}>
            <Content />
        </Suspense>
    );
}

async function Content() {
    const { t } = await getT();
    const settings = await getNotificationSettings();
    if (!settings) notFound();
    return (
        <>
            <PageHeader title={t("notify.settings")} />
            <NotificationSettings settings={settings} />
        </>
    );
}
