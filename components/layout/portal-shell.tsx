"use client";
/**
 * File: components/layout/portal-shell.tsx
 * Purpose: Chooses the frame of the company portal once the user is known (Step 44): residents get the resident app, everybody else the
 *          office shell. Rendered inside <Suspense> by the layout.
 */
import { use } from "react";
import type { CurrentUser } from "@/features/auth/types";
import { ForgetSnapshot } from "@/features/resident-app/components/app-effects";
import ResidentShell from "@/features/resident-app/components/resident-shell";
import { TimeZoneProvider } from "@/lib/time-zone";
import CompanyShell from "./company-shell";

type PortalShellProps = { userPromise: Promise<CurrentUser | undefined>; userMenu: React.ReactNode; bell: React.ReactNode; children: React.ReactNode };

// A resident's own login (scope "own"). Staff who also live here keep the office shell: they need its pages
const isResidentApp = (user: CurrentUser | undefined) => !!user?.residentId && !user.staffId && user.role?.scope === "own";

export default function PortalShell({ userPromise, userMenu, bell, children }: PortalShellProps) {
    const user = use(userPromise);
    if (user && isResidentApp(user)) {
        return (
            <TimeZoneProvider userPromise={userPromise}>
                <ResidentShell user={user} bell={bell}>
                    {children}
                </ResidentShell>
            </TimeZoneProvider>
        );
    }
    return (
        <>
            {/* The office's own installable app (Step 45); residents get their company's manifest from the resident shell. React moves it into <head> */}
            <link rel="manifest" href="/manifest.webmanifest" />
            <ForgetSnapshot />
            <CompanyShell userPromise={userPromise} userMenu={userMenu} bell={bell}>
                {children}
            </CompanyShell>
        </>
    );
}
