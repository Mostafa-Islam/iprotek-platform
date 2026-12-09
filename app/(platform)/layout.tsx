/**
 * File: app/(platform)/layout.tsx
 * Purpose: Layout of the iProtek Super Admin portal (/platform…): dark indigo sidebar, topbar and the
 *          platform login's user box. proxy.ts keeps company users out; the API answers 403 anyway.
 */
import { Suspense } from "react";
import PlatformShell from "@/components/layout/platform-shell";
import UserMenu from "@/features/auth/components/user-menu";

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
    return (
        <PlatformShell
            // Server component passed into the client shell; streams in when /auth/me answers
            userMenu={
                <Suspense fallback={<span className="size-9 animate-pulse rounded-full bg-border" />}>
                    <UserMenu portal="platform" />
                </Suspense>
            }
        >
            {children}
        </PlatformShell>
    );
}
