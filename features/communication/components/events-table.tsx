"use client";
/**
 * File: features/communication/components/events-table.tsx
 * Purpose: Events for the office (Step 42): the list (search + status; when, place, audience, answers), the "New Event" button, and
 *          AttendeesTable (who is going / not going, with guests). "now" comes from the page, so server and browser agree.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { PartyPopper, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { cn } from "@/lib/utils";
import { EVENT_STATE_LABEL, EVENT_STATE_TONE, eventState, type Attendee, type CommunityEvent, type EventState, type FormOptions } from "../types";
import EventForm from "./event-form";
import { AddButton } from "./parts";

type Row = CommunityEvent & { state: EventState };
const col = columnHelper<Row>();
const STATE_OPTIONS = (Object.keys(EVENT_STATE_LABEL) as EventState[]).map((value) => ({ value, label: EVENT_STATE_LABEL[value] }));

export function AddEventButton({ options, defaultOpen }: { options: FormOptions; defaultOpen: boolean }) {
    return <AddButton label="New Event" description="Saved as a draft — publish it from its page" icon={PartyPopper} basePath="/events" defaultOpen={defaultOpen} form={(props) => <EventForm options={options} {...props} />} />;
}

const COLUMNS = col.columns([
    col.accessor("title", {
        header: ({ column }) => <ColumnHeader column={column} title="Event" />,
        cell: ({ row: { original: e } }) => (
            <div>
                <Link href={`/events/${e.id}`} dir="auto" className="font-semibold text-ink hover:text-primary-600 hover:underline">
                    {e.title}
                </Link>
                <p className="text-caption text-ink-3">{e.placeText}</p>
            </div>
        ),
    }),
    col.accessor("startsAt", {
        header: ({ column }) => <ColumnHeader column={column} title="Starts" />,
        cell: ({ getValue }) => (
            <span className="text-small text-ink-2">
                <FormattedDate value={getValue()} time />
            </span>
        ),
        meta: { className: "w-44" },
    }),
    col.accessor((e) => e.audience.label, { id: "audience", header: ({ column }) => <ColumnHeader column={column} title="For" />, cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue()}</span> }),
    col.accessor("places", {
        header: ({ column }) => <ColumnHeader column={column} title="Places taken" />,
        cell: ({ row: { original: e } }) =>
            e.rsvpEnabled ? (
                <div className="text-small">
                    <p className={cn("font-medium", e.capacity !== null && e.places >= e.capacity ? "text-warning-ink" : "text-ink")}>
                        {e.places}
                        {e.capacity !== null && ` of ${e.capacity}`}
                    </p>
                    <p className="text-caption text-ink-3">{e.going} residents going</p>
                </div>
            ) : (
                <span className="text-small text-ink-3">No answers asked</span>
            ),
        meta: { className: "w-40" },
    }),
    col.accessor("state", {
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ getValue }) => (
            <Badge tone={EVENT_STATE_TONE[getValue()]} dot>
                {EVENT_STATE_LABEL[getValue()]}
            </Badge>
        ),
        meta: { className: "w-32" },
    }),
]);

export default function EventsTable({ data, now }: { data: CommunityEvent[]; now: number }) {
    const [search, setSearch] = useState("");
    const [state, setState] = useState("");
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.map((e) => ({ ...e, state: eventState(e, now) })).filter((e) => (!state || e.state === state) && (!text || [e.title, e.placeText, e.audience.label].some((v) => v.toLowerCase().includes(text))));
    }, [data, now, search, state]);

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search events" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, place, audience" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Statuses" value={state} options={STATE_OPTIONS} onChange={setState} />
            </div>

            <DataTable
                columns={COLUMNS}
                data={filtered}
                getRowId={(e) => e.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <PartyPopper className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No events</p>
                        <p className="text-small">Invite residents to a dinner, a course or a community day.</p>
                    </div>
                }
            />
        </>
    );
}

// ---------- Attendees ----------

const acol = columnHelper<Attendee>();
const ATTENDEE_COLUMNS = acol.columns([
    acol.accessor("residentName", { header: ({ column }) => <ColumnHeader column={column} title="Resident" />, cell: ({ getValue }) => <span className="font-medium text-ink">{getValue()}</span> }),
    acol.accessor("unitNumber", {
        header: ({ column }) => <ColumnHeader column={column} title="Unit" />,
        cell: ({ row: { original: a } }) => (
            <span className="text-small text-ink-2">
                {a.unitNumber} · {a.buildingName}
            </span>
        ),
    }),
    acol.accessor("answer", { header: ({ column }) => <ColumnHeader column={column} title="Answer" />, cell: ({ getValue }) => <Badge tone={getValue() === "GOING" ? "success" : "neutral"}>{getValue() === "GOING" ? "Going" : "Not going"}</Badge>, meta: { className: "w-32" } }),
    acol.accessor("guests", { header: ({ column }) => <ColumnHeader column={column} title="Guests" />, cell: ({ getValue }) => getValue(), meta: { className: "w-24" } }),
    acol.accessor("answeredAt", {
        header: ({ column }) => <ColumnHeader column={column} title="Answered" />,
        cell: ({ getValue }) => (
            <span className="text-small text-ink-2">
                <FormattedDate value={getValue()} time />
            </span>
        ),
        meta: { className: "w-44" },
    }),
]);

export function AttendeesTable({ data }: { data: Attendee[] }) {
    return <DataTable columns={ATTENDEE_COLUMNS} data={data} getRowId={(a) => a.id} emptyState={<p className="text-small">Nobody answered yet.</p>} />;
}
