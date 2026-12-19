/**
 * File: features/dashboard/components/dashboard-hero.tsx
 * Purpose: Full-width banner at the top of the dashboard (soft primary gradient + light shine / dot pattern, white
 *          text): "Welcome, <first name>", the company name with the weather chip beside it, the live date and time
 *          (company time zone) and, on the end side, up to 3 headline numbers (Buildings, Units, Occupancy %) — only
 *          those the user may see (the core section of GET /dashboard/core). The chip and the numbers stream in their
 *          own <Suspense> (nothing shown until loaded), so the banner never waits for the API.
 */
import { Suspense } from "react";
import Link from "next/link";
import type { CurrentUser } from "@/features/auth/types";
import { formatLongDate } from "@/lib/format";
import { getCoreDashboard } from "../data";
import LiveClock from "./live-clock";
import WeatherChip from "./weather-chip";
import { Tx } from "@/i18n/tx";

export default function DashboardHero({ user, tz }: { user: CurrentUser | undefined; tz: string }) {
    const firstName = user?.name.split(" ")[0] ?? "";
    return (
        <section className="relative overflow-hidden rounded-hero bg-linear-to-br from-primary-600 to-primary-500 p-6 text-white shadow-card sm:p-8">
            {/* ---------- Shine + dot pattern (decoration) ---------- */}
            <div aria-hidden className="pointer-events-none absolute -end-24 -top-32 size-80 rounded-full bg-white/15 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-40 start-1/3 size-80 rounded-full bg-primary-100/10 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(white_1px,transparent_1px)] bg-size-[18px_18px] opacity-10" />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                {/* ---------- Greeting, company, weather, date ---------- */}
                <div className="min-w-0">
                    <p className="text-small font-medium text-white/80"><Tx>Welcome{firstName ? `, ${firstName}` : ""}</Tx></p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <h1 className="text-h1 font-bold sm:text-display">{user?.company?.name ?? ""}</h1>
                        <Suspense fallback={null}>
                            <WeatherChip tz={tz} />
                        </Suspense>
                    </div>
                    <LiveClock tz={tz} initialDate={formatLongDate(new Date().toISOString(), tz)} />
                </div>

                {/* ---------- Headline numbers ---------- */}
                <Suspense fallback={null}>
                    <HeroNumbers />
                </Suspense>
            </div>
        </section>
    );
}

// Buildings / Units / Occupancy — each only when the user may see it; each links to its list
async function HeroNumbers() {
    const { locations } = await getCoreDashboard();
    if (!locations) return null;
    const items = [
        { label: "Buildings", value: String(locations.buildings), href: "/locations/buildings" },
        locations.units !== null && { label: "Units", value: String(locations.units), href: "/locations/units" },
        { label: "Occupancy", value: `${locations.occupancyRate} %`, href: "/locations/buildings", title: `${locations.occupiedUnits} of ${locations.rentableUnits} units occupied` },
    ].filter((i): i is { label: string; value: string; href: string; title?: string } => !!i);

    return (
        <ul className="flex flex-wrap gap-2 motion-safe:animate-fade-in">
            {items.map((i) => (
                <li key={i.label}>
                    <Link href={i.href} title={i.title} className="block min-w-24 rounded-control px-4 py-2 ring-1 ring-white/20 transition hover:bg-white/10">
                        <span className="block text-caption font-medium text-white/75">{i.label}</span>
                        <span className="block text-h1 font-bold tabular-nums">{i.value}</span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
