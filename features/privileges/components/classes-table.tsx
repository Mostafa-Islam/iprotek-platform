"use client";
/**
 * File: features/privileges/components/classes-table.tsx
 * Purpose: Classes for the office (Step 44): timetable, place, the next date with its seats; "Add Class".
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Plus, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import { cn } from "@/lib/utils";
import { KIND_LABEL, KIND_OPTIONS, scheduleText } from "../tones";
import type { ClassRow, PrivilegeOptions } from "../types";
import ClassForm from "./class-form";
import { PRIMARY_BUTTON } from "./parts";

const col = columnHelper<ClassRow>();
const COLUMNS = col.columns([
    col.accessor("title", {
        header: ({ column }) => <ColumnHeader column={column} title="Class" />,
        cell: ({ row: { original: c } }) => (
            <div>
                <Link href={`/classes/${c.id}`} className="font-semibold text-ink hover:text-primary-600 hover:underline">
                    {c.title}
                </Link>
                <p className="text-caption text-ink-3">{[c.code, KIND_LABEL[c.kind], c.instructor].filter(Boolean).join(" · ")}</p>
            </div>
        ),
    }),
    col.accessor("startTime", { header: ({ column }) => <ColumnHeader column={column} title="When" />, cell: ({ row: { original: c } }) => <span className="text-small text-ink-2">{scheduleText(c)}</span> }),
    col.accessor("placeText", {
        header: ({ column }) => <ColumnHeader column={column} title="Place" />,
        cell: ({ row: { original: c } }) => (
            <div className="text-small text-ink-2">
                {c.placeText}
                <p className="text-caption text-ink-3">For {c.buildingName ?? "every building"}</p>
            </div>
        ),
    }),
    col.accessor((c) => c.next?.startsAt ?? "", {
        id: "next",
        header: ({ column }) => <ColumnHeader column={column} title="Next date" />,
        cell: ({ row: { original: c } }) =>
            c.next ? (
                <div className="text-small text-ink-2">
                    <FormattedDate value={c.next.startsAt} time />
                    <p className={cn("text-caption", c.next.booked >= c.next.capacity ? "text-warning-ink" : "text-ink-3")}>
                        {c.next.booked} of {c.next.capacity} seats
                    </p>
                </div>
            ) : (
                <span className="text-small text-ink-3">None</span>
            ),
        meta: { className: "w-44" },
    }),
    col.accessor("status", { header: ({ column }) => <ColumnHeader column={column} title="Status" />, cell: ({ getValue }) => <Badge tone={getValue() === "ACTIVE" ? "success" : "neutral"} dot>{getValue() === "ACTIVE" ? "Active" : "Inactive"}</Badge>, meta: { className: "w-28" } }),
]);

export default function ClassesTable({ data, options, today, canCreate, defaultOpen }: { data: ClassRow[]; options: PrivilegeOptions; today: string; canCreate: boolean; defaultOpen: boolean }) {
    const [search, setSearch] = useState("");
    const [kind, setKind] = useState("");
    const { open, show, close } = useOpenFromUrl(defaultOpen && canCreate);
    const rows = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((c) => (!kind || c.kind === kind) && (!text || [c.code, c.title, c.instructor ?? "", c.placeText].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, kind]);

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search classes" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search class, instructor, place" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Kinds" value={kind} options={KIND_OPTIONS} onChange={setKind} />
                {canCreate && (
                    <button type="button" onClick={show} className={cn(PRIMARY_BUTTON, "ms-auto")}>
                        <Plus className="size-4" /> Add Class
                    </button>
                )}
            </div>
            <DataTable columns={COLUMNS} data={rows} getRowId={(c) => c.id} emptyState={<p className="text-small">No classes yet. Plan yoga, swimming or a kids&apos; class for your residents.</p>} />
            <Modal open={open} onClose={close} icon={CalendarDays} title="Add Class" className="max-w-3xl">
                <ClassForm options={options} today={today} onClose={close} />
            </Modal>
        </>
    );
}
