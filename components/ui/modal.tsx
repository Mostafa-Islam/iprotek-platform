"use client";
/**
 * File: components/ui/modal.tsx
 * Purpose: Large centered modal (popup) built on the native <dialog> element.
 * Handles: dark backdrop, Esc to close, click outside to close, focus inside the modal.
 *          A click outside closes it only when the press STARTED outside too — pressing inside the form
 *          (e.g. selecting text) and releasing on the backdrop does not close it.
 */
import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tx, useTr } from "@/i18n/tx";

type ModalProps = {
    open: boolean;
    onClose: () => void;
    icon?: LucideIcon;
    title: string;
    description?: string;
    className?: string; // e.g. max width
    children: React.ReactNode;
};

export default function Modal({ open, onClose, icon: Icon, title, description, className, children }: ModalProps) {
    const tr = useTr();
    const ref = useRef<HTMLDialogElement>(null);
    // true while a press that started on the dark backdrop (not inside the box) is going on
    const downOnBackdrop = useRef(false);

    // Open / close the native dialog when "open" changes
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            // Esc key closes the dialog → tell the parent
            onClose={onClose}
            // Remember where the press started: on the backdrop itself, or inside the box
            onPointerDown={(e) => {
                downOnBackdrop.current = e.target === ref.current;
            }}
            // Close only when the press AND the release were both on the backdrop (a drag out of the form doesn't close it)
            onClick={(e) => {
                if (downOnBackdrop.current && e.target === ref.current) onClose();
                downOnBackdrop.current = false;
            }}
            className={cn(
                "m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-card bg-surface p-0 text-ink shadow-pop backdrop:bg-ink/40 backdrop:backdrop-blur-sm",
                className,
            )}
        >
            {/* Render content only while open (fresh form each time) */}
            {open && (
                <div className="flex max-h-[90vh] flex-col">
                    {/* ---------- Header ---------- */}
                    <div className="flex items-start gap-3 border-b border-border bg-primary-50/60 px-6 py-4">
                        {Icon && (
                            <span className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-600 text-white">
                                <Icon className="size-5" />
                            </span>
                        )}
                        <div>
                            <h2 className="text-h3 font-semibold text-primary-700"><Tx>{title}</Tx></h2>
                            {description && <p className="text-small text-ink-2"><Tx>{description}</Tx></p>}
                        </div>
                        <button type="button" onClick={onClose} aria-label={tr("Close")} className="ms-auto rounded-control p-1.5 text-ink-2 hover:bg-primary-100">
                            <X className="size-5" />
                        </button>
                    </div>

                    {/* ---------- Body (the form) ---------- */}
                    <div className="min-h-0 flex-1">{children}</div>
                </div>
            )}
        </dialog>
    );
}