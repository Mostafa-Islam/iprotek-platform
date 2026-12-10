"use client";
/**
 * File: components/ui/print-button.tsx
 * Purpose: "Print" button → the browser's print dialog (paper or "Save as PDF"). Hidden in the printout itself.
 *          Used by the asset QR labels page (the page has its own print styles).
 */
import { Printer } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PrintButton({ label = "Print", className }: { label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={cn("inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 print:hidden", className)}
    >
      <Printer className="size-4" />
      {label}
    </button>
  );
}
