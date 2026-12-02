/**
 * File: features/locations/components/building-stack.tsx
 * Purpose: Generic "building drawing" — a stack of floor rows, each with small unit boxes.
 * It only DRAWS: callers decide the rows, colors, labels and links (adapters).
 * Used by: the Add Building preview (color = category) and the Building View tab (color = occupancy).
 */
import Link from "next/link";
import { cn } from "@/lib/utils";

// One unit box
export type StackCell = {
    key: string;
    title: string;          // native tooltip
    className: string;      // color classes, e.g. "bg-primary-500"
    label?: string;         // short text inside the box (only in "md" size)
    href?: string;          // makes the box a link
    dimmed?: boolean;       // faded (e.g. not matching a search)
    highlighted?: boolean;  // ring around it (e.g. search match)
};

// One floor row
export type StackRow = {
    key: string;
    code: string;           // B1 / G / 03 / R
    name?: string;          // shown in "md" size
    basement?: boolean;     // darker background
    side?: React.ReactNode; // extra info at the end of the row (e.g. "92%")
    cells: StackCell[];
};

// Color legend item
export type StackLegend = { label: string; className: string };

type BuildingStackProps = {
    rows: StackRow[];                          // already in top-down order
    legend?: StackLegend[];
    size?: "sm" | "md";                        // sm = tiny preview boxes, md = labeled boxes
    maxHeightClass?: string;                   // e.g. "max-h-80"
    onCellHover?: (key: string | null) => void; // tells the parent which box is hovered
};

export default function BuildingStack({ rows, legend, size = "sm", maxHeightClass = "max-h-80", onCellHover }: BuildingStackProps) {
    const md = size === "md";

    return (
        <div>
            {/* ---------- Legend ---------- */}
            {legend && (
                <div className="mb-3 flex flex-wrap gap-3 text-caption text-ink-2">
                    {legend.map((l) => (
                        <span key={l.label} className="flex items-center gap-1.5">
                            <span className={cn("size-3 rounded-sm", l.className)} />
                            {l.label}
                        </span>
                    ))}
                </div>
            )}

            {/* ---------- Roof edge + floors ---------- */}
            <div className={cn("overflow-y-auto rounded-t-xl border border-border-strong bg-bg/60 p-2", maxHeightClass)}>
                {rows.map((row) => (
                    <div key={row.key} className={cn("flex items-center gap-2 border-b border-border py-1.5 last:border-0", row.basement && "bg-ink/5")}>
                        {/* Level code (+ name in md size) */}
                        <div className={cn("shrink-0", md ? "w-28" : "w-8 text-center")}>
                            <span className="font-mono text-caption font-semibold text-ink-3">{row.code}</span>
                            {md && row.name && <span className="ms-2 text-caption text-ink-2">{row.name}</span>}
                        </div>

                        {/* Unit boxes */}
                        <div className="flex flex-1 flex-wrap gap-1">
                            {row.cells.length === 0 && <span className="text-caption text-ink-3">—</span>}
                            {row.cells.map((cell) => {
                                const boxClass = cn(
                                    "rounded-sm transition",
                                    md ? "grid h-7 min-w-9 place-items-center px-1 text-[10px] font-semibold text-white" : "h-4 w-5",
                                    cell.className,
                                    cell.dimmed && "opacity-25",
                                    cell.highlighted && "ring-2 ring-danger ring-offset-1"
                                );
                                const hover = {
                                    onMouseEnter: () => onCellHover?.(cell.key),
                                    onMouseLeave: () => onCellHover?.(null),
                                };

                                // Link box (click opens the unit) or plain box
                                return cell.href ? (
                                    <Link key={cell.key} href={cell.href} title={cell.title} className={boxClass} {...hover}>
                                        {md && cell.label}
                                    </Link>
                                ) : (
                                    <span key={cell.key} title={cell.title} className={boxClass} {...hover}>
                                        {md && cell.label}
                                    </span>
                                );
                            })}
                        </div>

                        {/* Side info */}
                        {row.side && <div className="shrink-0">{row.side}</div>}
                    </div>
                ))}
            </div>

            {/* Ground line */}
            <div className="h-1.5 rounded-b-md bg-ink-3/60" />
        </div>
    );
}