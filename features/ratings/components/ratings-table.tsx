"use client";
/**
 * File: features/ratings/components/ratings-table.tsx
 * Purpose: Ratings of finished jobs for the office (Step 43, ratings.view): job, stars, comment, resident, who did it, and what was done
 *          about a low rating. ⋯ on a waiting low one (ratings.edit): "Mark as handled" (note) or "Open a work request" (needs
 *          work-requests.create and Asset & Maintenance; the resident stays the requester).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardList, Search, Star } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import DialogFooter from "@/components/ui/dialog-footer";
import FilterSelect from "@/components/ui/filter-select";
import Field, { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { Stars } from "@/components/ui/star-rating";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { handleRating, openFollowUp } from "../actions";
import { jobHref, RATING_SOURCE_LABEL, RATING_SOURCE_OPTIONS, type Rating } from "../types";

const col = columnHelper<Rating>();

type Step = { kind: "handle" | "follow-up"; rating: Rating };

export default function RatingsTable({ data, canEdit, canFollowUp }: { data: Rating[]; canEdit: boolean; canFollowUp: boolean }) {
    const [search, setSearch] = useState("");
    const [source, setSource] = useState("");
    const [buildingId, setBuildingId] = useState("");
    const [step, setStep] = useState<Step | null>(null);

    const buildings = useMemo(() => [...new Map(data.map((r) => [r.buildingId, r.buildingName])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const filtered = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((r) => (!source || r.sourceType === source) && (!buildingId || r.buildingId === buildingId) && (!text || [r.sourceCode, r.sourceTitle, r.residentName, r.comment ?? "", r.vendorName ?? "", ...r.staffNames].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, source, buildingId]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("createdAt", {
                    header: ({ column }) => <ColumnHeader column={column} title="Rated" />,
                    cell: ({ getValue }) => <span className="text-small whitespace-nowrap text-ink-2"><FormattedDate value={getValue()} /></span>,
                    meta: { className: "w-32" },
                }),
                col.accessor("sourceCode", {
                    header: ({ column }) => <ColumnHeader column={column} title="Job" />,
                    cell: ({ row: { original: r } }) => (
                        <div>
                            <Link href={jobHref(r)} className="font-mono font-semibold text-primary-600 hover:underline">
                                {r.sourceCode}
                            </Link>
                            <p className="text-caption text-ink-3">
                                {RATING_SOURCE_LABEL[r.sourceType]} · {r.sourceTitle}
                            </p>
                        </div>
                    ),
                }),
                col.accessor("stars", {
                    header: ({ column }) => <ColumnHeader column={column} title="Rating" />,
                    cell: ({ row: { original: r } }) => (
                        <div className="max-w-sm">
                            <Stars value={r.stars} />
                            {r.comment && <p className="mt-1 text-small text-ink-2">{r.comment}</p>}
                        </div>
                    ),
                }),
                col.accessor("residentName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Resident" />,
                    cell: ({ row: { original: r } }) => (
                        <div className="text-small">
                            <p className="text-ink">{r.residentName}</p>
                            <p className="text-caption text-ink-3">{[r.unitNumber, r.buildingName].filter(Boolean).join(" · ")}</p>
                        </div>
                    ),
                }),
                col.accessor((r) => [...r.staffNames, r.vendorName].filter(Boolean).join(", "), {
                    id: "doneBy",
                    header: ({ column }) => <ColumnHeader column={column} title="Done by" />,
                    cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue() || "—"}</span>,
                }),
                col.display({
                    id: "state",
                    header: () => "Office",
                    cell: ({ row: { original: r } }) =>
                        !r.low ? null : r.handledAt ? (
                            <div className="text-small">
                                <Badge tone="success">Handled</Badge>
                                <p className="mt-1 text-caption text-ink-3">
                                    {r.followUpId ? (
                                        <Link href={`/work-requests/${r.followUpId}`} className="text-primary-600 hover:underline">
                                            {r.followUpCode}
                                        </Link>
                                    ) : (
                                        r.handleNote
                                    )}{" "}
                                    · {r.handledByName}
                                </p>
                            </div>
                        ) : (
                            <Badge tone="danger" dot>
                                Waiting
                            </Badge>
                        ),
                    meta: { className: "w-48" },
                }),
                col.display({
                    id: "actions",
                    header: () => <span className="sr-only">Actions</span>,
                    cell: ({ row: { original: r } }) =>
                        canEdit && r.low && !r.handledAt ? (
                            <RowMenu
                                items={[
                                    { label: "Mark as handled", icon: CheckCircle2, onSelect: () => setStep({ kind: "handle", rating: r }) },
                                    { label: "Open a work request", icon: ClipboardList, onSelect: () => setStep({ kind: "follow-up", rating: r }), hidden: !canFollowUp },
                                ]}
                            />
                        ) : null,
                    meta: { className: "w-14" },
                }),
            ]),
        [canEdit, canFollowUp],
    );

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search ratings" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search job, resident, comment" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Job types" value={source} options={RATING_SOURCE_OPTIONS} onChange={setSource} />
                <FilterSelect label="Buildings" value={buildingId} options={buildings} onChange={setBuildingId} />
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(r) => r.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Star className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No ratings here</p>
                        <p className="text-small">Residents can rate a finished job for 14 days.</p>
                    </div>
                }
            />

            <Modal open={!!step} onClose={() => setStep(null)} className="max-w-lg" title={step?.kind === "follow-up" ? "Open a work request" : "Mark as handled"} description={step ? `${step.rating.sourceCode} · ${step.rating.stars} of 5 · ${step.rating.residentName}` : undefined}>
                {step && <StepForm step={step} onClose={() => setStep(null)} />}
            </Modal>
        </>
    );
}

// One text (handled) or title + description (work request)
function StepForm({ step, onClose }: { step: Step; onClose: () => void }) {
    const router = useRouter();
    const followUp = step.kind === "follow-up";
    const [title, setTitle] = useState(`Again: ${step.rating.sourceTitle}`.slice(0, 150));
    const [text, setText] = useState(followUp ? [`${step.rating.sourceCode} was rated ${step.rating.stars} of 5.`, step.rating.comment].filter(Boolean).join("\n") : "");
    const { pending, error, run } = useAction();

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                if (followUp) run(() => openFollowUp(step.rating.id, { title, description: text }), (r) => router.push(`/work-requests/${r.workRequestId}`));
                else run(() => handleRating(step.rating.id, text), onClose);
            }}
        >
            <div className="space-y-4 p-6">
                {followUp && (
                    <Field label="Title" htmlFor="title" required>
                        <input id="title" value={title} maxLength={150} onChange={(e) => setTitle(e.target.value)} className={cn(inputClass, "h-10")} />
                    </Field>
                )}
                <Field label={followUp ? "What has to be done" : "What was done"} htmlFor="text" required hint={followUp ? "The resident sees this request and can follow it" : "e.g. Called the resident, the team came back the same day"}>
                    <textarea id="text" rows={4} value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <DialogFooter label={followUp ? "Open request" : "Mark as handled"} pending={pending} error={error} disabled={text.trim().length < 3} onClose={onClose} />
        </form>
    );
}
