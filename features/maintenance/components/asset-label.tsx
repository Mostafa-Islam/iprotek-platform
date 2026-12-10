/**
 * File: features/maintenance/components/asset-label.tsx
 * Purpose: One printed asset QR label (server component — the QR is drawn on the server).
 *          Content: QR (<QR_BASE_URL>/a/<code>), asset code (large), asset name, building / level / unit, company name.
 *          Never a cost. Two sizes: "sheet" = 63.5 × 33.9 mm (A4 sheet of 24), "single" = 50 × 30 mm (label printer).
 *          Sizes are in mm / pt so the screen preview and the paper match.
 */
import QrCode from "@/components/ui/qr-code";
import { cn } from "@/lib/utils";
import { assetScanUrl } from "../scan-url";
import type { AssetLabel as AssetLabelData, LabelLayout } from "../types";

// Building · level · unit (the parts that exist)
const placeOf = (l: AssetLabelData) => [l.buildingName, l.unitNumber ?? l.levelName].filter(Boolean).join(" · ");

// Box, QR and text sizes per layout
const SIZES: Record<LabelLayout, { box: string; qr: string; code: string; name: string; small: string }> = {
    sheet: { box: "h-[33.9mm] w-[63.5mm] gap-[2mm] p-[2mm]", qr: "size-[29.9mm]", code: "text-[11pt]", name: "text-[7.5pt]", small: "text-[6.5pt]" },
    single: { box: "h-[30mm] w-[50mm] gap-[1.5mm] p-[1.5mm]", qr: "size-[27mm]", code: "text-[8.5pt]", name: "text-[6pt]", small: "text-[5pt]" },
};

type AssetLabelProps = { label: AssetLabelData; layout: LabelLayout; companyName: string };

export default function AssetLabel({ label, layout, companyName }: AssetLabelProps) {
    const size = SIZES[layout];
    return (
        <div
            className={cn(
                "flex items-center overflow-hidden bg-white text-black",
                // Screen preview: a light outline (the paper has its own cut lines) — none in print
                "outline outline-1 outline-dashed outline-border print:outline-none",
                size.box,
            )}
        >
            {/* ---------- QR (error correction M + quiet zone, drawn by QrCode) ---------- */}
            <QrCode value={assetScanUrl(label.assetCode)} title={`QR code for ${label.assetCode}`} className={cn("shrink-0", size.qr)} />

            {/* ---------- Text ---------- */}
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-[0.8mm] leading-tight">
                <span className={cn("font-mono font-bold tracking-tight", size.code)}>{label.assetCode}</span>
                <span className={cn("line-clamp-2 font-semibold", size.name)}>{label.name}</span>
                <span className={cn("line-clamp-2", size.small)}>{placeOf(label)}</span>
                <span className={cn("truncate text-[#555]", size.small)}>{companyName}</span>
            </div>
        </div>
    );
}
