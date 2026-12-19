"use client";
/**
 * File: components/ui/detail-header.tsx
 * Purpose: Header for detail pages — back button, blue title, sub-line (IDs),
 * badges and the page's buttons on the right. Optional "media" (e.g. the asset's main photo) sits before the title.
 */
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Tx, useTr } from "@/i18n/tx";

type DetailHeaderProps = {
  backHref: string;           // where the back arrow goes (the list page)
  title: string;
  subtitle?: string;          // e.g. "BLD-002 • PRL"
  badges?: React.ReactNode;   // status badges next to the subtitle
  actions?: React.ReactNode;  // buttons on the right (none = nothing is shown)
  media?: React.ReactNode;    // small picture before the title (asset main photo)
};

export default function DetailHeader({ backHref, title, subtitle, badges, actions, media }: DetailHeaderProps) {
  const tr = useTr();
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        {/* Back to list */}
        <Link
          href={backHref}
          aria-label={tr("Back")}
          className="mt-1 grid size-9 shrink-0 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-primary-50"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" />
        </Link>

        {media}

        {/* Title + sub-line + badges */}
        <div className="min-w-0">
          <h1 dir="auto" className="break-words text-h1 font-bold text-primary-600">{title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-ink-2">
            {subtitle && <span><Tx>{subtitle}</Tx></span>}
            {badges}
          </div>
        </div>
      </div>

      {/* Right side: the page's own buttons */}
      {actions}
    </div>
  );
}
