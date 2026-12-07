"use client";
/**
 * File: lib/time-zone.tsx
 * Purpose: The company time zone for client components.
 *          CompanyShell puts the (not awaited) current-user promise in context; useTimeZone()
 *          reads it with use() — client components showing dates render inside the pages'
 *          <Suspense>, and the promise is already resolved there, so nothing waits.
 */
import { createContext, use, useContext } from "react";
import { DEFAULT_TIME_ZONE } from "./format";

// Only what we need from the user: the company's time zone (from GET /auth/me)
type UserWithTimeZone = { company: { timeZone?: string } | null } | undefined;

const TimeZoneContext = createContext<Promise<UserWithTimeZone> | null>(null);

export function TimeZoneProvider({ userPromise, children }: { userPromise: Promise<UserWithTimeZone>; children: React.ReactNode }) {
    return <TimeZoneContext value={userPromise}>{children}</TimeZoneContext>;
}

// "Asia/Qatar" (or the company's setting)
export function useTimeZone(): string {
    const promise = useContext(TimeZoneContext);
    if (!promise) return DEFAULT_TIME_ZONE;
    return use(promise)?.company?.timeZone ?? DEFAULT_TIME_ZONE;
}
