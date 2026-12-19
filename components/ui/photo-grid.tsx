"use client";
/**
 * File: components/ui/photo-grid.tsx
 * Purpose: Shared photo gallery: lazy thumbnails in a grid, a large view (Modal) with previous / next
 *          (also ← / → keys) and "Open original", and an optional "⋯" menu per photo (delete, set main…).
 *          Images come through the Next file proxy (/api/files/…), which adds the login token. No resizing yet:
 *          thumbnails load the stored file (lazy, small box). Used by work requests, work orders and assets.
 */
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, ImageIcon, Star } from "lucide-react";
import Modal from "./modal";
import RowMenu, { type RowMenuItem } from "./row-menu";
import { Tx, useTr } from "@/i18n/tx";

export type GridPhoto = {
    id: string;
    url: string; // /api/files/…
    fileName: string;
    caption?: string; // e.g. "Before · Rajesh Kumar"
    main?: boolean; // star badge (asset main photo)
};

type PhotoGridProps = {
    photos: GridPhoto[];
    menu?: (photo: GridPhoto) => RowMenuItem[]; // "⋯" items per photo (hidden when empty)
    emptyText?: string;
};

export default function PhotoGrid({ photos, menu, emptyText = "No photos" }: PhotoGridProps) {
    const tr = useTr();
    const [open, setOpen] = useState<number | null>(null); // index in the large view

    // ← / → move between photos while the large view is open
    useEffect(() => {
        if (open === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % photos.length));
            if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, photos.length]);

    if (!photos.length) {
        return (
            <p className="flex items-center gap-2 text-small text-ink-3">
                <ImageIcon className="size-4" /> <Tx>{emptyText}</Tx>
            </p>
        );
    }

    // A photo removed while the large view showed it → close it
    const current = open !== null ? photos[open] : undefined;

    return (
        <>
            {/* ---------- Thumbnails ---------- */}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((p, i) => {
                    const items = menu?.(p).filter((m) => !m.hidden) ?? [];
                    return (
                        <li key={p.id} className="group relative overflow-hidden rounded-control border border-border bg-bg">
                            <button type="button" onClick={() => setOpen(i)} title={p.fileName} className="block w-full">
                                {/* eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly) */}
                                <img src={p.url} alt={p.fileName} loading="lazy" decoding="async" className="aspect-4/3 w-full object-cover transition-transform group-hover:scale-[1.02]" />
                            </button>
                            {p.main && (
                                <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-surface/90 px-2 py-0.5 text-caption font-medium text-warning-ink shadow-card">
                                    <Star className="size-3 fill-current" /> <Tx>Main</Tx>
                                </span>
                            )}
                            {items.length > 0 && (
                                <div className="absolute end-1.5 top-1.5 rounded-control bg-surface/90 shadow-card">
                                    <RowMenu items={items} />
                                </div>
                            )}
                            {p.caption && <p className="truncate border-t border-border bg-surface px-2 py-1 text-caption text-ink-3">{p.caption}</p>}
                        </li>
                    );
                })}
            </ul>

            {/* ---------- Large view ---------- */}
            <Modal open={!!current} onClose={() => setOpen(null)} icon={ImageIcon} title={current?.fileName ?? ""} description={current?.caption} className="max-w-5xl">
                {current && (
                    <div className="flex flex-col gap-3 p-4">
                        <div className="relative grid place-items-center rounded-control bg-ink/90">
                            {/* eslint-disable-next-line @next/next/no-img-element -- private, proxied image */}
                            <img src={current.url} alt={current.fileName} className="max-h-[65vh] w-auto object-contain" />
                            {photos.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        aria-label={tr("Previous photo")}
                                        onClick={() => setOpen((open! - 1 + photos.length) % photos.length)}
                                        className="absolute start-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-card hover:bg-surface"
                                    >
                                        <ChevronLeft className="size-5 rtl:rotate-180" />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={tr("Next photo")}
                                        onClick={() => setOpen((open! + 1) % photos.length)}
                                        className="absolute end-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-card hover:bg-surface"
                                    >
                                        <ChevronRight className="size-5 rtl:rotate-180" />
                                    </button>
                                </>
                            )}
                        </div>
                        <div className="flex items-center justify-between text-small text-ink-3">
                            <span>
                                <Tx>{open! + 1} of {photos.length}</Tx>
                            </span>
                            <a href={current.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-primary-600 hover:underline">
                                <ExternalLink className="size-4" /> <Tx>Open original</Tx>
                            </a>
                        </div>
                    </div>
                )}
            </Modal>
        </>
    );
}
