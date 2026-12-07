"use client";
/**
 * File: features/maintenance/ppm/components/ppm-toast.tsx
 * Purpose: Bottom corner message of the plan commands (green = done, red = error / nothing created).
 */
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PpmMessage } from "./use-ppm-commands";

export default function PpmToast({ message, onClose }: { message: PpmMessage | null; onClose: () => void }) {
    if (!message) return null;
    const Icon = message.tone === "success" ? CheckCircle2 : AlertTriangle;
    return (
        <div
            role={message.tone === "success" ? "status" : "alert"}
            className={cn(
                "fixed end-6 bottom-6 z-50 flex max-w-md items-start gap-2 rounded-control border px-4 py-3 text-small font-medium shadow-pop",
                message.tone === "success" ? "border-success-line bg-success-soft text-success-ink" : "border-danger-line bg-danger-soft text-danger-ink"
            )}
        >
            <Icon className="mt-0.5 size-4 shrink-0" />
            <span className="flex-1">{message.text}</span>
            <button type="button" onClick={onClose} className="underline">
                Close
            </button>
        </div>
    );
}
