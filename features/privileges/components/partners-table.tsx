"use client";
/**
 * File: features/privileges/components/partners-table.tsx
 * Purpose: Partners for the office (Step 44): category, dates, offers, how often their offers were used; "Add Partner".
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, Store } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CATEGORY_LABEL, CATEGORY_OPTIONS } from "../tones";
import type { PartnerRow } from "../types";
import PartnerForm from "./partner-form";
import { PRIMARY_BUTTON } from "./parts";

const col = columnHelper<PartnerRow>();
const COLUMNS = col.columns([
    col.accessor("name", {
        header: ({ column }) => <ColumnHeader column={column} title="Partner" />,
        cell: ({ row: { original: p } }) => (
            <div>
                <Link href={`/privileges/partners/${p.id}`} className="font-semibold text-ink hover:text-primary-600 hover:underline">
                    {p.name}
                </Link>
                <p className="text-caption text-ink-3">{p.code}</p>
            </div>
        ),
    }),
    col.accessor((p) => CATEGORY_LABEL[p.category], { id: "category", header: ({ column }) => <ColumnHeader column={column} title="Category" />, cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue()}</span> }),
    col.accessor("startsOn", {
        header: ({ column }) => <ColumnHeader column={column} title="Active" />,
        cell: ({ row: { original: p } }) => (
            <span className="text-small text-ink-2">
                {formatDate(p.startsOn)} – {p.endsOn ? formatDate(p.endsOn) : "open"}
            </span>
        ),
    }),
    col.accessor("offers", { header: ({ column }) => <ColumnHeader column={column} title="Offers" />, cell: ({ getValue }) => getValue(), meta: { className: "w-24" } }),
    col.accessor("redemptions", { header: ({ column }) => <ColumnHeader column={column} title="Used" />, cell: ({ getValue }) => getValue(), meta: { className: "w-24" } }),
    col.accessor("status", {
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row: { original: p } }) => (
            <div className="flex flex-wrap gap-1">
                <Badge tone={p.status === "ACTIVE" ? "success" : "neutral"} dot>
                    {p.status === "ACTIVE" ? "Active" : "Inactive"}
                </Badge>
                {!p.hasLink && <Badge tone="warning">No page link</Badge>}
            </div>
        ),
        meta: { className: "w-48" },
    }),
]);

export default function PartnersTable({ data, today, canCreate }: { data: PartnerRow[]; today: string; canCreate: boolean }) {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [adding, setAdding] = useState(false);
    const rows = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((p) => (!category || p.category === category) && (!text || [p.code, p.name, p.nameAr ?? ""].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, category]);

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search partners" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search partner" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Categories" value={category} options={CATEGORY_OPTIONS} onChange={setCategory} />
                {canCreate && (
                    <button type="button" onClick={() => setAdding(true)} className={cn(PRIMARY_BUTTON, "ms-auto")}>
                        <Plus className="size-4" /> Add Partner
                    </button>
                )}
            </div>
            <DataTable columns={COLUMNS} data={rows} getRowId={(p) => p.id} emptyState={<p className="text-small">No partners yet. Add shops and restaurants that give your residents an offer.</p>} />
            <Modal open={adding} onClose={() => setAdding(false)} icon={Store} title="Add Partner" className="max-w-2xl">
                <PartnerForm today={today} onClose={() => setAdding(false)} />
            </Modal>
        </>
    );
}
