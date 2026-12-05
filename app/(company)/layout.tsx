/**
 * File: app/(company)/layout.tsx
 * Purpose: Layout for all company pages — sidebar, topbar and the logged-in user box.
 */
import { Suspense } from "react";
import CompanyShell from "@/components/layout/company-shell";
import UserMenu from "@/features/auth/components/user-menu";
import { getCurrentUser } from "@/features/auth/data";

export default function CompanyLayout({ children }: LayoutProps<"/">) {
    // Not awaited: the promise is passed down and the sidebar reads it inside <Suspense>,
    // so the page doesn't wait for /auth/me before it starts showing
    const userPromise = getCurrentUser();

    return (
        <CompanyShell
            userPromise={userPromise}
            // Server component passed into the client shell; streams in when /auth/me answers
            userMenu={
                <Suspense fallback={<span className="size-9 animate-pulse rounded-full bg-border" />}>
                    <UserMenu />
                </Suspense>
            }
        >
            {children}
        </CompanyShell>
    );
}