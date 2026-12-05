"use client";
/**
 * File: components/ui/row-menu.tsx
 * Purpose: "⋯" button that opens a small actions menu for a table row.
 *          The menu uses position: fixed, so the table's scroll area can't cut it off.
 *          Closes on: item click, click outside, Esc, scroll, resize.
 */
import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type RowMenuItem = {
    label: string;
    icon: LucideIcon;
    onSelect: () => void;
    danger?: boolean;   // red style (delete)
    hidden?: boolean;   // not shown (e.g. "Activate" when already active)
};

export default function RowMenu({ items }: { items: RowMenuItem[] }) {
    // Screen position of the open menu; null = closed
    const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    // While open: close on Esc, page scroll or window resize
    useEffect(() => {
        if (!pos) return;
        const close = () => setPos(null);
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
        window.addEventListener("scroll", close, true);
        window.addEventListener("resize", close);
        document.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("scroll", close, true);
            window.removeEventListener("resize", close);
            document.removeEventListener("keydown", onKey);
        };
    }, [pos]);

    // Open under the button, right edges aligned
    const toggle = () => {
        if (pos) return setPos(null);
        const rect = buttonRef.current!.getBoundingClientRect();
        setPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    };

    const visible = items.filter((item) => !item.hidden);
    if (visible.length === 0) return null;

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                onClick={toggle}
                aria-label="More actions"
                aria-expanded={!!pos}
                className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50"
            >
                <MoreHorizontal className="size-4" />
            </button>

            {pos && (
                <>
                    {/* Invisible full-screen layer: a click anywhere outside closes the menu */}
                    <div className="fixed inset-0 z-40" onClick={() => setPos(null)} />

                    <div role="menu" style={{ top: pos.top, right: pos.right }} className="fixed z-50 min-w-48 rounded-control border border-border bg-surface p-1 shadow-pop">
                        {visible.map((item) => (
                            <button
                                key={item.label}
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setPos(null);
                                    item.onSelect();
                                }}
                                className={cn(
                                    "flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-start text-small font-medium",
                                    item.danger ? "text-danger hover:bg-danger-soft" : "text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                                )}
                            >
                                <item.icon className="size-4" />
                                {item.label}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </>
    );
}