/**
 * File: features/notifications/components/bell.tsx
 * Purpose: The bell of both shells (Step 44, server component): link to /notifications with the number of unread ones. Shows nothing extra
 *          while it loads; a support visit has no own notifications.
 */
import Link from "next/link";
import { Bell } from "lucide-react";
import { getCurrentUser } from "@/features/auth/data";
import { getT } from "@/i18n/server";
import { getNotifications } from "../data";

export default async function NotificationBell() {
    const user = await getCurrentUser();
    if (!user || user.kind !== "company") return null;
    const { t } = await getT();
    const { unread } = await getNotifications();
    return (
        <Link href="/notifications" aria-label={unread ? t("notify.unread", { n: unread }) : t("notify.title")} className="relative grid size-10 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
            <Bell className="size-5" />
            {unread > 0 && <span className="absolute end-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unread > 99 ? "99+" : unread}</span>}
        </Link>
    );
}
