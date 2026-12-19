"use client";
/**
 * File: features/resident-app/components/logout-button.tsx
 * Purpose: Log out of the resident app (Step 44): first the offline copy and this phone's push subscription go, then the session.
 */
import { useTransition } from "react";
import { Loader2, LogOut } from "lucide-react";
import { logout } from "@/features/auth/actions";
import { unsubscribePush } from "@/features/notifications/actions";
import { currentSubscription } from "@/features/notifications/push-browser";
import { useT } from "@/i18n/provider";
import { clearSnapshots } from "../snapshot";

export default function LogoutButton() {
    const t = useT();
    const [pending, start] = useTransition();
    const leave = () =>
        start(async () => {
            // A device that can't be cleaned never keeps somebody logged in
            await clearSnapshots().catch(() => undefined);
            const subscription = await currentSubscription().catch(() => null);
            if (subscription) {
                await unsubscribePush({ endpoint: subscription.endpoint }).catch(() => undefined);
                await subscription.unsubscribe().catch(() => false);
            }
            await logout();
        });
    return (
        <button type="button" onClick={leave} disabled={pending} className="flex w-full items-center gap-4 px-5 py-4 text-start font-medium text-danger hover:bg-danger-soft">
            {pending ? <Loader2 className="size-5 animate-spin" /> : <LogOut className="size-5" />} {t("more.logout")}
        </button>
    );
}
