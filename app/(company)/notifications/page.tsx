/**
 * File: app/(company)/notifications/page.tsx
 * URL: /notifications
 * Purpose: My notifications (Step 44, every company login): the last 50, newest first.
 */
import { Suspense } from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import NotificationList from "@/features/notifications/components/notification-list";
import { getNotifications } from "@/features/notifications/data";
import { getT } from "@/i18n/server";

export default function NotificationsPage() {
    return (
        <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-border" />}>
            <Content />
        </Suspense>
    );
}

async function Content() {
    const { t } = await getT();
    return (
        <>
            <PageHeader
                title={t("notify.title")}
                actions={
                    <Link href="/notification-settings" className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg">
                        <Settings className="size-4" /> {t("notify.settings")}
                    </Link>
                }
            />
            <NotificationList list={await getNotifications()} />
        </>
    );
}
