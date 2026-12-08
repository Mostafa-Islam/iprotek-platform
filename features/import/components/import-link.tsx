/**
 * File: features/import/components/import-link.tsx
 * Purpose: "Import" button for list pages (Units, Users, Staff, Assets, Vendors, Spare Parts): opens the
 *          import wizard with that entity selected. Pages wrap it in <Can permission="<entity>.create">.
 */
import Link from "next/link";
import { Upload } from "lucide-react";
import { importHref } from "../entities";
import type { ImportEntityKey } from "../types";

export default function ImportLink({ entity }: { entity: ImportEntityKey }) {
    return (
        <Link href={importHref(entity)} className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg">
            <Upload className="size-4" />
            Import
        </Link>
    );
}
