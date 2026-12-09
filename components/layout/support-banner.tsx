"use client";
/**
 * File: components/layout/support-banner.tsx
 * Purpose: Strip at the top of the company portal during a support visit ("Enter company"):
 *          "Viewing IMS as iProtek support (read-only) — Exit". The info icon's tooltip shows the visit's reason
 *          and when it ends. Exit ends the visit (its token stops working) and goes back to the company's page
 *          in the Super Admin portal. Every request of the visit is logged by the API.
 */
import { useTransition } from "react";
import { Eye, Info, Loader2, LogOut, ShieldAlert } from "lucide-react";
import type { SupportMode } from "@/features/auth/types";
import { exitSupport } from "@/features/platform/actions";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type SupportBannerProps = {
    companyName: string;
    timeZone: string; // company time zone (end time in the tooltip)
    visit: { sessionId: string; mode: SupportMode; reason: string | null; expiresAt: string; companyId: string };
};

export default function SupportBanner({ companyName, timeZone, visit }: SupportBannerProps) {
    const [pending, startTransition] = useTransition();
    const full = visit.mode === "FULL";

    // Tooltip text: reason + end time
    const details = `${visit.reason ? `Reason: ${visit.reason}\n` : "No reason given\n"}Ends at ${formatDateTime(visit.expiresAt, timeZone)} (1 hour)`;

    return (
        <div
            role="status"
            className={cn(
                "flex flex-wrap items-center gap-3 px-6 py-2 text-small font-medium text-white",
                full ? "bg-danger" : "bg-platform"
            )}
        >
            {full ? <ShieldAlert className="size-4 shrink-0" /> : <Eye className="size-4 shrink-0" />}
            <span>
                Viewing <span className="font-semibold">{companyName}</span> as iProtek support{" "}
                {full ? "(full access — changes are saved and logged)" : "(read-only)"}
            </span>

            {/* Reason + end time on hover / focus */}
            <span tabIndex={0} title={details} aria-label={details} className="grid size-6 cursor-help place-items-center rounded-full hover:bg-white/15 focus:bg-white/15 focus:outline-none">
                <Info className="size-4" />
            </span>

            {/* ---------- Exit ---------- */}
            <button
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => exitSupport(visit.sessionId, visit.companyId))}
                className="ms-auto inline-flex h-8 items-center gap-2 rounded-control bg-white/15 px-3 font-semibold hover:bg-white/25 disabled:opacity-60"
            >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4 rtl:rotate-180" />}
                Exit
            </button>
        </div>
    );
}
