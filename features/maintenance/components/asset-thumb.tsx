"use client";
/**
 * File: features/maintenance/components/asset-thumb.tsx
 * Purpose: Small square thumbnail of an asset's main photo (Asset Register rows, asset page header).
 *          No resizing yet: the stored photo loads lazily into a fixed small box (the proxy caches it for a day).
 *          No main photo — or the image can't load (e.g. outside the user's buildings → 404) → a box icon.
 */
import { useState } from "react";
import { Boxes } from "lucide-react";
import { cn } from "@/lib/utils";
import { assetFileUrl } from "../paths";

type AssetThumbProps = { assetId: string; mainPhotoId?: string; name: string; size?: "sm" | "lg" };

export default function AssetThumb({ assetId, mainPhotoId, name, size = "sm" }: AssetThumbProps) {
    const [failed, setFailed] = useState(false);
    const box = cn("shrink-0 overflow-hidden rounded-control border border-border bg-bg", size === "sm" ? "size-10" : "size-16");

    if (!mainPhotoId || failed) {
        return (
            <span className={cn(box, "grid place-items-center text-ink-3")} aria-hidden>
                <Boxes className={size === "sm" ? "size-4" : "size-6"} />
            </span>
        );
    }
    return (
        <span className={box}>
            {/* eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly) */}
            <img src={assetFileUrl(assetId, mainPhotoId)} alt={name} loading="lazy" decoding="async" onError={() => setFailed(true)} className="size-full object-cover" />
        </span>
    );
}
