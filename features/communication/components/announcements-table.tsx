"use client";
/**
 * File: features/communication/components/announcements-table.tsx
 * Purpose: Announcements list for the office (Step 42) — search + state filter, then title, audience, dates, how many read it, state and
 *          the ⋯ actions. Also AddAnnouncementButton (the page's "New Announcement"). Rows are already limited to the user's scope.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Megaphone, Pin, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ANNOUNCEMENT_STATE_LABEL, ANNOUNCEMENT_STATE_TONE, type Announcement, type AnnouncementState, type Can, type FormOptions } from "../types";
import AnnouncementActions from "./announcement-actions";
import AnnouncementForm from "./announcement-form";
import { AddButton } from "./parts";

const col = columnHelper<Announcement>();
const STATE_OPTIONS = (Object.keys(ANNOUNCEMENT_STATE_LABEL) as AnnouncementState[]).map((value) => ({ value, label: ANNOUNCEMENT_STATE_LABEL[value] }));

export function AddAnnouncementButton({ options, defaultOpen }: { options: FormOptions; defaultOpen: boolean }) {
    return (
        <AddButton label="New Announcement" description="Saved as a draft — publish it from its page" icon={Megaphone} basePath="/announcements" defaultOpen={defaultOpen} form={(props) => <AnnouncementForm options={options} {...props} />} />
    );
}

export default function AnnouncementsTable({ data, options, can }: { data: Announcement[]; options?: FormOptions; can: Can }) {
    const [search, setSearch] = useState("");
    const [state, setState] = useState("");

    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((a) => (!state || a.state === state) && (!text || a.title.toLowerCase().includes(text) || a.audience.label.toLowerCase().includes(text)));
    }, [data, search, state]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("title", {
                    header: ({ column }) => <ColumnHeader column={column} title="Announcement" />,
                    cell: ({ row: { original: a } }) => (
                        <div>
                            <Link href={`/announcements/${a.id}`} dir="auto" className="font-semibold text-ink hover:text-primary-600 hover:underline">
                                {a.title}
                            </Link>
                            <p className="mt-1 flex flex-wrap gap-1.5">
                                {a.priority === "IMPORTANT" && <Badge tone="danger">Important</Badge>}
                                {a.pinned && (
                                    <Badge tone="primary">
                                        <Pin className="size-3" /> Pinned
                                    </Badge>
                                )}
                            </p>
                        </div>
                    ),
                }),
                col.accessor((a) => a.audience.label, { id: "audience", header: ({ column }) => <ColumnHeader column={column} title="For" />, cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue()}</span> }),
                col.accessor("startsOn", {
                    header: ({ column }) => <ColumnHeader column={column} title="Shown" />,
                    cell: ({ row: { original: a } }) => (
                        <span className="text-small text-ink-2">
                            {formatDate(a.startsOn)} – {a.endsOn ? formatDate(a.endsOn) : "until archived"}
                        </span>
                    ),
                    meta: { className: "w-56" },
                }),
                col.accessor("readCount", {
                    header: ({ column }) => <ColumnHeader column={column} title="Read" />,
                    cell: ({ row: { original: a } }) =>
                        a.state === "DRAFT" ? <span className="text-ink-3">—</span> : <span title={`${a.reach} residents are in the audience now`}>{a.readCount}</span>,
                    meta: { className: "w-24" },
                }),
                col.accessor("state", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ getValue }) => (
                        <Badge tone={ANNOUNCEMENT_STATE_TONE[getValue()]} dot>
                            {ANNOUNCEMENT_STATE_LABEL[getValue()]}
                        </Badge>
                    ),
                    meta: { className: "w-32" },
                }),
                col.display({ id: "actions", header: () => <span className="sr-only">Actions</span>, cell: ({ row }) => <AnnouncementActions announcement={row.original} options={options} can={can} />, meta: { className: "w-14" } }),
            ]),
        [options, can]
    );

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search announcements" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or audience" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Statuses" value={state} options={STATE_OPTIONS} onChange={setState} />
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(a) => a.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Megaphone className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No announcements</p>
                        <p className="text-small">Write one to show it on the residents&apos; home page.</p>
                    </div>
                }
            />
        </>
    );
}
