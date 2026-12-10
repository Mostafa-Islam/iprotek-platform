"use client";
/**
 * File: features/maintenance/components/asset-label-bar.tsx
 * Purpose: QR label actions above the Asset Register (Step 30), shown in the DataTable's bulk bar:
 *          "Print labels (N)" = the ticked rows, "Print all in this filter (N)" = every row left after the filter bar
 *          and the column filters (all pages, in the table's order). Both open /assets/labels with the asset CODES
 *          (short, readable URL). Above 200 the button is disabled with a hint — the API refuses more (400).
 */
import Link from "next/link";
import { QrCode } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAX_LABELS, type Asset } from "../types";

type AssetLabelBarProps = { selected: Asset[]; shown: Asset[]; clearSelection: () => void };

// Codes → print page (A4 sheet by default)
const labelsHref = (assets: Asset[]) => `/assets/labels?codes=${encodeURIComponent(assets.map((a) => a.assetCode).join(","))}&layout=sheet`;

export default function AssetLabelBar({ selected, shown, clearSelection }: AssetLabelBarProps) {
    return (
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-2.5 text-small">
            <QrCode className="size-4 text-ink-3" />
            <span className="me-auto text-ink-2">
                {selected.length ? `${selected.length} selected` : "QR labels: tick assets, or print every asset in the current filter"}
                {selected.length > 0 && (
                    <button type="button" onClick={clearSelection} className="ms-2 font-medium text-primary-600 hover:underline">
                        Clear
                    </button>
                )}
            </span>
            {selected.length > 0 && <PrintLink assets={selected} label={`Print labels (${selected.length})`} primary />}
            <PrintLink assets={shown} label={`Print all in this filter (${shown.length})`} />
        </div>
    );
}

// Link to the print page, or a disabled button (none / too many)
function PrintLink({ assets, label, primary = false }: { assets: Asset[]; label: string; primary?: boolean }) {
    const className = cn(
        "inline-flex h-8 items-center rounded-control px-3 font-medium",
        primary ? "bg-primary-600 text-white hover:bg-primary-700" : "border border-border bg-surface text-ink-2 hover:bg-bg",
    );
    const problem = assets.length === 0 ? "No assets to print" : assets.length > MAX_LABELS ? `At most ${MAX_LABELS} labels per print — narrow the filter or select fewer` : null;
    if (problem) {
        return (
            <button type="button" disabled title={problem} className={cn(className, "cursor-not-allowed opacity-50")}>
                {label}
            </button>
        );
    }
    return (
        <Link href={labelsHref(assets)} className={className}>
            {label}
        </Link>
    );
}
