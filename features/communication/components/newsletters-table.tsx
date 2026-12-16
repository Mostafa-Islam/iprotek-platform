"use client";
/**
 * File: features/communication/components/newsletters-table.tsx
 * Purpose: Newsletters / memos for the office (Step 42): the list (search + status; kind, audience, when, delivery numbers), the
 *          "New Newsletter" button, and RecipientsTable (who got it: read, email sent / waiting / failed / no address — never the
 *          addresses, those are in the Email log).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Newspaper, Search, UsersRound } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { RESIDENT_TYPE_INFO } from "@/features/users/types";
import { cn } from "@/lib/utils";
import {
    NEWSLETTER_KIND_LABEL,
    NEWSLETTER_STATUS_LABEL,
    NEWSLETTER_STATUS_TONE,
    RECIPIENT_EMAIL_LABEL,
    RECIPIENT_EMAIL_TONE,
    type FormOptions,
    type Newsletter,
    type NewsletterStatus,
    type Recipient,
    type RecipientEmail,
} from "../types";
import NewsletterForm from "./newsletter-form";
import { AddButton } from "./parts";

const options = <K extends string>(labels: Record<K, string>) => (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));
const STATUS_OPTIONS = options<NewsletterStatus>(NEWSLETTER_STATUS_LABEL);
const EMAIL_OPTIONS = options<RecipientEmail>(RECIPIENT_EMAIL_LABEL);

export function AddNewsletterButton({ options: formOptions, defaultOpen }: { options: FormOptions; defaultOpen: boolean }) {
    return <AddButton label="New Newsletter" description="Saved as a draft — add files, preview and send it from its page" icon={Newspaper} basePath="/newsletters" defaultOpen={defaultOpen} form={(props) => <NewsletterForm options={formOptions} {...props} />} />;
}

// ---------- List ----------

const col = columnHelper<Newsletter>();
const COLUMNS = col.columns([
    col.accessor("title", {
        header: ({ column }) => <ColumnHeader column={column} title="Title" />,
        cell: ({ row: { original: n } }) => (
            <div>
                <Link href={`/newsletters/${n.id}`} dir="auto" className="font-semibold text-ink hover:text-primary-600 hover:underline">
                    {n.title}
                </Link>
                <p className="text-caption text-ink-3">
                    {NEWSLETTER_KIND_LABEL[n.kind]} · by {n.createdByName}
                    {n.files.length > 0 && ` · ${n.files.length} file(s)`}
                </p>
            </div>
        ),
    }),
    col.accessor((n) => n.audience.label, { id: "audience", header: ({ column }) => <ColumnHeader column={column} title="For" />, cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue()}</span> }),
    col.accessor((n) => n.sentAt ?? n.scheduledFor ?? n.createdAt, {
        id: "when",
        header: ({ column }) => <ColumnHeader column={column} title="When" />,
        cell: ({ row: { original: n } }) => <span className="text-small text-ink-2">{n.sentAt || n.scheduledFor ? <FormattedDate value={(n.sentAt ?? n.scheduledFor)!} time /> : "—"}</span>,
        meta: { className: "w-44" },
    }),
    col.accessor((n) => n.delivery?.residents ?? 0, {
        id: "delivery",
        header: ({ column }) => <ColumnHeader column={column} title="Delivery" />,
        cell: ({ row: { original: n } }) =>
            n.delivery ? (
                <div className="text-small">
                    <p className="text-ink">
                        {n.delivery.residents} residents · {n.delivery.read} read
                    </p>
                    <p className="text-caption text-ink-3">
                        Email: {n.delivery.sent} sent{n.delivery.waiting > 0 && `, ${n.delivery.waiting} waiting`}
                        {n.delivery.failed > 0 && <span className="font-medium text-danger-ink">, {n.delivery.failed} failed</span>}
                        {n.delivery.noEmail > 0 && `, ${n.delivery.noEmail} no address`}
                    </p>
                </div>
            ) : (
                <span className="text-ink-3">—</span>
            ),
        meta: { className: "w-56" },
    }),
    col.accessor("status", {
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ getValue }) => (
            <Badge tone={NEWSLETTER_STATUS_TONE[getValue()]} dot>
                {NEWSLETTER_STATUS_LABEL[getValue()]}
            </Badge>
        ),
        meta: { className: "w-32" },
    }),
]);

export default function NewslettersTable({ data }: { data: Newsletter[] }) {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((n) => (!status || n.status === status) && (!text || n.title.toLowerCase().includes(text) || n.audience.label.toLowerCase().includes(text)));
    }, [data, search, status]);

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <SearchBox label="Search newsletters" placeholder="Search title or audience" value={search} onChange={setSearch} />
                <FilterSelect label="Statuses" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
            </div>
            <DataTable
                columns={COLUMNS}
                data={filtered}
                getRowId={(n) => n.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Newspaper className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No newsletters</p>
                        <p className="text-small">Write one to reach residents in Messages and by email.</p>
                    </div>
                }
            />
        </>
    );
}

// ---------- Recipients of a sent one ----------

const rcol = columnHelper<Recipient>();
const RECIPIENT_COLUMNS = rcol.columns([
    rcol.accessor("residentName", {
        header: ({ column }) => <ColumnHeader column={column} title="Resident" />,
        cell: ({ row: { original: r } }) => (
            <div>
                <p className="font-medium text-ink">{r.residentName}</p>
                <p className="text-caption text-ink-3">{RESIDENT_TYPE_INFO[r.residentType].label}</p>
            </div>
        ),
    }),
    rcol.accessor("unitNumber", {
        header: ({ column }) => <ColumnHeader column={column} title="Unit" />,
        cell: ({ row: { original: r } }) => (
            <span className="text-small text-ink-2">
                {r.unitNumber} · {r.buildingName}
            </span>
        ),
    }),
    rcol.accessor("email", { header: ({ column }) => <ColumnHeader column={column} title="Email" />, cell: ({ getValue }) => <Badge tone={RECIPIENT_EMAIL_TONE[getValue()]}>{RECIPIENT_EMAIL_LABEL[getValue()]}</Badge>, meta: { className: "w-44" } }),
    rcol.accessor("readAt", {
        header: ({ column }) => <ColumnHeader column={column} title="Read in Messages" />,
        cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue() ? <FormattedDate value={getValue()!} time /> : "Not yet"}</span>,
        meta: { className: "w-44" },
    }),
]);

export function RecipientsTable({ data }: { data: Recipient[] }) {
    const [search, setSearch] = useState("");
    const [email, setEmail] = useState("");
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((r) => (!email || r.email === email) && (!text || [r.residentName, r.unitNumber, r.buildingName].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, email]);

    return (
        <section>
            <h2 className="mb-3 flex items-center gap-2 text-h3 font-semibold text-ink">
                <UsersRound className="size-5 text-primary-600" /> Recipients
            </h2>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <SearchBox label="Search recipients" placeholder="Search name or unit" value={search} onChange={setSearch} />
                <FilterSelect label="Emails" value={email} options={EMAIL_OPTIONS} onChange={setEmail} />
            </div>
            <DataTable columns={RECIPIENT_COLUMNS} data={filtered} getRowId={(r) => r.id} emptyState={<p className="text-small">No recipients match.</p>} />
        </section>
    );
}

function SearchBox({ label, placeholder, value, onChange }: { label: string; placeholder: string; value: string; onChange: (v: string) => void }) {
    return (
        <div className="relative">
            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cn(inputClass, "h-9 w-64 ps-9")} />
        </div>
    );
}
