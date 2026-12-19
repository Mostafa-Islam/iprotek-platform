/**
 * File: app/(company)/layout.tsx
 * Purpose: Layout for all company pages: the office shell (sidebar, topbar, user box) or, for a resident's login, the resident app
 *          (Step 44; PortalShell chooses once the user is known). While /auth/me loads: an empty frame.
 */
import { Suspense } from "react";
import PortalShell from "@/components/layout/portal-shell";
import UserMenu from "@/features/auth/components/user-menu";
import { getCurrentUser } from "@/features/auth/data";
import NotificationBell from "@/features/notifications/components/bell";

export default function CompanyLayout({ children }: LayoutProps<"/">) {
    // Not awaited: the promise is passed down and read inside <Suspense>
    const userPromise = getCurrentUser();

    return (
        <Suspense fallback={<div className="min-h-screen bg-bg" aria-hidden />}>
            <PortalShell
                userPromise={userPromise}
                // Server components passed into the client shell; they stream in when the API answers
                userMenu={
                    <Suspense fallback={<span className="size-9 animate-pulse rounded-full bg-border" />}>
                        <UserMenu />
                    </Suspense>
                }
                bell={
                    <Suspense fallback={<span className="size-10" />}>
                        <NotificationBell />
                    </Suspense>
                }
            >
                {children}
            </PortalShell>
        </Suspense>
    );
}