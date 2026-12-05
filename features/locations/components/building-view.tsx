"use client";
/**
 * File: features/locations/components/building-view.tsx
 * Purpose: "Building View" tab — the building drawn floor by floor with every unit as a box.
 *   • Color by Occupancy (occupied / vacant / inactive / common area) or by Unit Type
 *   • Search highlights a unit, hover shows details in a side card, click opens the unit page
 *   • Occupancy % per floor + summary counts
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { MousePointerClick, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import BuildingStack, { type StackLegend, type StackRow } from "./building-stack";
import { UNIT_TYPE_TONE } from "../tones";
import type { Level, Unit, UnitType } from "../types";

type ColorBy = "occupancy" | "type";

// ---------- Colors ----------
// Occupancy colors (common areas always teal, inactive units gray)
const OCCUPANCY_BOX = {
    occupied: "bg-primary-500 hover:bg-primary-700",
    vacant: "bg-warning hover:bg-warning-ink",
    inactive: "bg-border-strong text-ink-2 hover:bg-ink-3",
    area: "bg-teal hover:bg-teal/80",
};
const OCCUPANCY_LEGEND: StackLegend[] = [
    { label: "Occupied", className: OCCUPANCY_BOX.occupied },
    { label: "Vacant", className: OCCUPANCY_BOX.vacant },
    { label: "Inactive", className: OCCUPANCY_BOX.inactive },
    { label: "Common area", className: OCCUPANCY_BOX.area },
];

// Type colors
const TYPE_BOX: Record<UnitType, string> = {
    Apartment: "bg-primary-500 hover:bg-primary-700",
    Office: "bg-indigo hover:bg-indigo/80",
    Retail: "bg-purple hover:bg-purple/80",
    Parcel: "bg-warning hover:bg-warning-ink",
    Parking: "bg-ink-3 hover:bg-ink-2",
    "Common Area": "bg-teal hover:bg-teal/80",
};
const TYPE_LEGEND: StackLegend[] = (Object.keys(TYPE_BOX) as UnitType[]).map((t) => ({ label: t, className: TYPE_BOX[t] }));

// Which color a unit gets for the chosen mode
function colorOf(u: Unit, colorBy: ColorBy) {
    if (colorBy === "type") return TYPE_BOX[u.type];
    if (u.category === "area") return OCCUPANCY_BOX.area;
    if (u.status === "inactive") return OCCUPANCY_BOX.inactive;
    return OCCUPANCY_BOX[u.occupancy];
}

// Short label inside the box: "PRL-0304" → "04", "Main Lobby" → "ML"
function shortLabel(u: Unit) {
    if (u.category === "area") return u.name.split(" ").map((w) => w[0]).join("").slice(0, 2);
    return u.name.slice(-2);
}

type BuildingViewProps = {
    levels: Level[];
    units: Unit[];
};

export default function BuildingView({ levels, units }: BuildingViewProps) {
    const [colorBy, setColorBy] = useState<ColorBy>("occupancy");
    const [search, setSearch] = useState("");
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    // Units grouped by level once (re-calculated only if the data changes)
    const unitsByLevel = useMemo(() => {
        const map = new Map<string, Unit[]>();
        for (const u of units) map.set(u.levelId, [...(map.get(u.levelId) ?? []), u]);
        return map;
    }, [units]);

    // Summary numbers (real units only, not common areas)
    const realUnits = units.filter((u) => u.category === "unit");
    const occupied = realUnits.filter((u) => u.occupancy === "occupied").length;
    const rate = realUnits.length ? Math.round((occupied / realUnits.length) * 100) : 0;

    // Search: matches unit ID or name (case-insensitive)
    const query = search.trim().toLowerCase();
    const matches = (u: Unit) => !query || u.id.toLowerCase().includes(query) || u.name.toLowerCase().includes(query);
    const matchCount = query ? units.filter(matches).length : 0;

    // ---------- Adapter: Level + Unit data → rows for the generic BuildingStack ----------
    const rows: StackRow[] = [...levels]
        .sort((a, b) => b.order - a.order) // top floor first
        .map((level) => {
            const levelUnits = unitsByLevel.get(level.id) ?? [];
            const pct = level.units ? Math.round((level.occupiedUnits / level.units) * 100) : 0;

            return {
                key: level.id,
                // API levels have a code (B1, G, 03, R); mock levels build it from the order
                code: level.code ?? (level.order === 0 ? "G" : String(level.order).padStart(2, "0")),
                name: level.name,
                // Floor occupancy % at the end of the row
                side: <span className={cn("text-caption font-semibold tabular-nums", pct >= 85 ? "text-success-ink" : "text-warning-ink")}>{pct}%</span>,
                cells: levelUnits.map((u) => ({
                    key: u.id,
                    title: `${u.name} · ${u.type} · ${u.category === "area" ? "Common area" : u.occupancy}`,
                    className: colorOf(u, colorBy),
                    label: shortLabel(u),
                    href: `/locations/units/${u.id}`,
                    dimmed: !!query && !matches(u),
                    highlighted: !!query && matches(u),
                })),
            };
        });

    const hovered = hoveredId ? units.find((u) => u.id === hoveredId) : undefined;

    return (
        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
            {/* ---------- Left: toolbar + building ---------- */}
            <section className="rounded-card border border-border bg-surface p-5 shadow-card">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                    {/* Color mode switch */}
                    <div className="flex rounded-control border border-border bg-bg p-0.5 text-small">
                        {(["occupancy", "type"] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                onClick={() => setColorBy(mode)}
                                className={cn("rounded-[8px] px-3 py-1.5 font-medium", colorBy === mode ? "bg-surface text-primary-700 shadow-sm" : "text-ink-2")}
                            >
                                Color by {mode === "occupancy" ? "Occupancy" : "Type"}
                            </button>
                        ))}
                    </div>

                    {/* Search */}
                    <div className="relative ms-auto">
                        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find unit, e.g. 0304" className={cn(inputClass, "h-9 w-56 ps-9")} />
                    </div>
                    {query && <span className="text-caption text-ink-3">{matchCount} found</span>}
                </div>

                <BuildingStack rows={rows} legend={colorBy === "occupancy" ? OCCUPANCY_LEGEND : TYPE_LEGEND} size="md" maxHeightClass="max-h-[560px]" onCellHover={setHoveredId} />
            </section>

            {/* ---------- Right: summary + hovered unit ---------- */}
            <aside className="space-y-4">
                {/* Summary */}
                <div className="rounded-card border border-border bg-surface p-5 shadow-card">
                    <p className="mb-3 font-semibold">Summary</p>
                    <div className="space-y-2 text-small">
                        <p className="flex justify-between"><span className="text-ink-2">Levels</span><b>{levels.length}</b></p>
                        <p className="flex justify-between"><span className="text-ink-2">Units</span><b>{realUnits.length}</b></p>
                        <p className="flex justify-between"><span className="text-ink-2">Occupied</span><b className="text-primary-700">{occupied}</b></p>
                        <p className="flex justify-between"><span className="text-ink-2">Vacant</span><b className="text-warning-ink">{realUnits.length - occupied}</b></p>
                        <p className="flex justify-between"><span className="text-ink-2">Common areas</span><b className="text-teal">{units.length - realUnits.length}</b></p>
                    </div>
                    {/* Occupancy bar */}
                    <div className="mt-4">
                        <p className="mb-1 flex justify-between text-caption text-ink-3"><span>Occupancy</span><span>{rate}%</span></p>
                        <div className="h-2 rounded-full bg-border">
                            <div className="h-full rounded-full bg-primary-500" style={{ width: `${rate}%` }} />
                        </div>
                    </div>
                </div>

                {/* Hovered unit details */}
                <div className="rounded-card border border-border bg-surface p-5 shadow-card">
                    {hovered ? (
                        <>
                            <p className="font-mono text-h3 font-bold text-primary-700">{hovered.name}</p>
                            <p className="mb-3 text-small text-ink-2">{hovered.levelName}</p>
                            <div className="mb-3 flex flex-wrap gap-1.5">
                                <Badge tone={UNIT_TYPE_TONE[hovered.type]}>{hovered.type}</Badge>
                                {hovered.category === "unit" &&
                                    (hovered.occupancy === "occupied" ? <Badge tone="primary">Occupied</Badge> : <Badge tone="warning">Vacant</Badge>)}
                                {hovered.status === "inactive" && <Badge tone="neutral">Inactive</Badge>}
                            </div>
                            <p className="text-small text-ink-2">Area: <b className="text-ink">{hovered.areaSqm} m²</b></p>
                            <p className="text-small text-ink-2">Leasable: <b className="text-ink">{hovered.leasable ? "Yes" : "No"}</b></p>
                            <Link href={`/locations/units/${hovered.id}`} className="mt-3 inline-block text-small font-medium text-primary-600 hover:underline">
                                Open unit →
                            </Link>
                        </>
                    ) : (
                        <div className="flex flex-col items-center py-4 text-center text-ink-3">
                            <MousePointerClick className="mb-2 size-6" />
                            <p className="text-small">Hover a unit to see its details. Click to open it.</p>
                        </div>
                    )}
                </div>
            </aside>
        </div>
    );
}