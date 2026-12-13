"use client";
/**
 * File: features/leasing/components/offers-table.tsx
 * Purpose: Offers list (Step 38b) — the rows of the chosen quick view (filtered by the API): code + prospect, unit +
 *          building, monthly rent (vs the asking rent when below it), term, valid until ("expired" from the API), status.
 *          Search and status filters narrow the rows the API sent.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { FileSignature, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import FormattedDate from "@/components/ui/formatted-date";
import { inputClass } from "@/components/ui/form/field";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { OFFER_STATUS_LABEL, OFFER_STATUS_OPTIONS, OFFER_STATUS_TONE } from "../tones";
import type { Offer } from "../types";

const col = columnHelper<Offer>();

const columns = col.columns([
    col.accessor("code", {
        header: ({ column }) => <ColumnHeader column={column} title="Offer" />,
        cell: ({ row }) => (
            <div>
                <Link href={`/leasing/offers/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                    {row.original.code}
                </Link>
                <p className="text-caption text-ink-3">{row.original.enquiry.prospectName}</p>
            </div>
        ),
    }),
    col.accessor("unitNumber", {
        header: ({ column }) => <ColumnHeader column={column} title="Unit" />,
        cell: ({ row }) => (
            <div className="text-small">
                <p className="text-ink">{row.original.unitNumber}</p>
                <p className="text-caption text-ink-3">{row.original.buildingName}</p>
            </div>
        ),
    }),
    col.accessor("monthlyRent", {
        header: ({ column }) => <ColumnHeader column={column} title="Rent / month" />,
        cell: ({ row }) => {
            const o = row.original;
            const below = o.askingRent !== undefined && o.monthlyRent < o.askingRent;
            return (
                <div className="text-small">
                    <p className="font-medium text-ink">{formatMoney(o.monthlyRent)}</p>
                    {below && <p className="text-caption text-warning-ink">Asking {formatMoney(o.askingRent!)}</p>}
                    {o.freeMonths > 0 && <p className="text-caption text-warning-ink">{o.freeMonths} free month(s)</p>}
                </div>
            );
        },
    }),
    col.accessor("startDate", {
        header: ({ column }) => <ColumnHeader column={column} title="Term" />,
        cell: ({ row }) => (
            <p className="text-small text-ink-2">
                <FormattedDate value={row.original.startDate} /> · {row.original.termMonths} mo
            </p>
        ),
    }),
    col.accessor("validUntil", {
        header: ({ column }) => <ColumnHeader column={column} title="Valid until" />,
        cell: ({ row }) => (
            <p className={cn("text-small", row.original.expired ? "font-medium text-danger-ink" : "text-ink-2")}>
                <FormattedDate value={row.original.validUntil} />
                {row.original.expired && " · passed"}
            </p>
        ),
    }),
    col.accessor("status", {
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => (
            <Badge tone={OFFER_STATUS_TONE[row.original.status]} dot>
                {OFFER_STATUS_LABEL[row.original.status]}
            </Badge>
        ),
        meta: { className: "w-48" },
    }),
]);

export default function OffersTable({ data }: { data: Offer[] }) {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");

    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((o) => (!status || o.status === status) && (!text || [o.code, o.enquiry.prospectName, o.unitNumber, o.buildingName].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, status]);

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search offers" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search code, prospect, unit" className={cn(inputClass, "h-9 w-60 ps-9")} />
                </div>
                <FilterSelect label="Statuses" value={status} options={OFFER_STATUS_OPTIONS} onChange={setStatus} />
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(o) => o.id}
                rowClassName={(o) => (o.expired ? "bg-danger-soft/30" : undefined)}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <FileSignature className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No offers here</p>
                        <p className="text-small">Offers are drafted from an enquiry (Pipeline).</p>
                    </div>
                }
            />
        </>
    );
}
