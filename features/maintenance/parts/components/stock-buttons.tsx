"use client";
/**
 * File: features/maintenance/parts/components/stock-buttons.tsx
 * Purpose: Receive / Adjust / Transfer buttons of the part detail header (spare-parts.edit) — each opens
 *          StockDialog; the API's message ("Received 10 pcs into Main Store") shows as a toast.
 *          useStockDialog() is shared with the ⋯ menu of the parts list.
 */
import { useEffect, useState } from "react";
import { ArrowLeftRight, CheckCircle2, PackagePlus, SlidersHorizontal, type LucideIcon } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { PartFormOptions } from "../types";
import StockDialog, { STOCK_ACTION_LABEL, type StockAction, type StockPart } from "./stock-dialog";

export const STOCK_ACTION_ICON: Record<StockAction, LucideIcon> = { receive: PackagePlus, adjust: SlidersHorizontal, transfer: ArrowLeftRight };

// Open dialog + toast, shared by the header buttons and the row menu
export function useStockDialog(part: StockPart, options: Pick<PartFormOptions, "stores" | "vendors">) {
    const [action, setAction] = useState<StockAction | null>(null);
    const [message, setMessage] = useState<string | null>(null);

    // Hide the toast after 4 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 4000);
        return () => clearTimeout(timer);
    }, [message]);

    const dialog = (
        <>
            <Modal open={!!action} onClose={() => setAction(null)} className="max-w-2xl" icon={action ? STOCK_ACTION_ICON[action] : PackagePlus} title={action ? STOCK_ACTION_LABEL[action] : ""} description={`${part.partCode} • ${part.name}`}>
                {action && (
                    <StockDialog
                        action={action}
                        part={part}
                        options={options}
                        onCancel={() => setAction(null)}
                        onDone={(text) => {
                            setAction(null);
                            setMessage(text);
                        }}
                    />
                )}
            </Modal>
            {message && (
                <div role="status" className="fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink shadow-pop">
                    <CheckCircle2 className="size-4" />
                    {message}
                </div>
            )}
        </>
    );
    return { open: setAction, dialog };
}

export default function StockButtons({ part, options }: { part: StockPart; options: Pick<PartFormOptions, "stores" | "vendors"> }) {
    const { open, dialog } = useStockDialog(part, options);
    return (
        <>
            {(["receive", "adjust", "transfer"] as const).map((a) => {
                const Icon = STOCK_ACTION_ICON[a];
                return (
                    <button
                        key={a}
                        type="button"
                        onClick={() => open(a)}
                        className={
                            a === "receive"
                                ? "inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
                                : "inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg"
                        }
                    >
                        <Icon className="size-4" />
                        {a === "receive" ? "Receive" : a === "adjust" ? "Adjust" : "Transfer"}
                    </button>
                );
            })}
            {dialog}
        </>
    );
}
