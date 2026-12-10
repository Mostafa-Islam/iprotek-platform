/**
 * File: components/ui/detail-header.tsx
 * Purpose: Header for detail pages — back button, blue title, sub-line (IDs),
 * badges and an Edit button on the right. Optional "media" (e.g. the asset's main photo) sits before the title.
 */
import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";

type DetailHeaderProps = {
  backHref: string;           // where the back arrow goes (the list page)
  title: string;
  subtitle?: string;          // e.g. "BLD-002 • PRL"
  badges?: React.ReactNode;   // status badges next to the subtitle
  actions?: React.ReactNode;  // replaces the default Edit button if given
  media?: React.ReactNode;    // small picture before the title (asset main photo)
};

export default function DetailHeader({ backHref, title, subtitle, badges, actions, media }: DetailHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        {/* Back to list */}
        <Link
          href={backHref}
          aria-label="Back"
          className="mt-1 grid size-9 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-primary-50"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" />
        </Link>

        {media}

        {/* Title + sub-line + badges */}
        <div>
          <h1 className="text-h1 font-bold text-primary-600">{title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-ink-2">
            {subtitle && <span>{subtitle}</span>}
            {badges}
          </div>
        </div>
      </div>

      {/* Right side: custom actions or default Edit button */}
      {actions ?? (
        <button type="button" className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
          <Pencil className="size-4" />
          Edit
        </button>
      )}
    </div>
  );
}
