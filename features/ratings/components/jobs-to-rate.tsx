"use client";
/**
 * File: features/ratings/components/jobs-to-rate.tsx
 * Purpose: "How did we do?" for residents (Step 43): their finished jobs still to rate, each with a Rate button → stars + an optional
 *          comment. Shown on My Services, Work Requests and the dashboard; nothing to rate → nothing is drawn. A rating can't be changed.
 */
import { useState } from "react";
import { CheckCircle2, Star } from "lucide-react";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import { StarInput } from "@/components/ui/star-rating";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { rateJob } from "../actions";
import type { JobToRate } from "../types";
import { Tx } from "@/i18n/tx";

export default function JobsToRate({ jobs, plain = false }: { jobs: JobToRate[]; plain?: boolean }) {
    const [job, setJob] = useState<JobToRate | null>(null);
    const [thanks, setThanks] = useState(false);
    if (jobs.length === 0 && !thanks) return null;

    return (
        <section className={plain ? undefined : "mb-6 rounded-card border border-warning-line bg-warning-soft/50 p-5"}>
            {!plain && (
                <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink">
                    <Star className="size-5 text-warning" /> <Tx>How did we do?</Tx>
                </h2>
            )}
            {thanks && (
                <p role="status" className="mb-3 flex items-center gap-2 text-small font-medium text-success-ink">
                    <CheckCircle2 className="size-4" /> <Tx>Thank you for your rating.</Tx>
                </p>
            )}
            <ul className="space-y-2">
                {jobs.map((j) => (
                    <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-border bg-surface px-4 py-3">
                        <div>
                            <p className="font-medium text-ink">{j.title}</p>
                            <p className="text-caption text-ink-3">
                                <span className="font-mono">{j.code}</span> <Tx>· done</Tx> <FormattedDate value={j.doneAt} /> <Tx>· rate until</Tx> <FormattedDate value={j.rateUntil} />
                            </p>
                        </div>
                        <button type="button" onClick={() => (setThanks(false), setJob(j))} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 text-small font-medium text-white hover:bg-primary-700">
                            <Star className="size-4" /> <Tx>Rate</Tx>
                        </button>
                    </li>
                ))}
            </ul>

            <Modal open={!!job} onClose={() => setJob(null)} className="max-w-lg" icon={Star} title="Rate this job" description={job ? `${job.code} · ${job.title}` : undefined}>
                {job && <RateForm job={job} onClose={() => setJob(null)} onDone={() => (setJob(null), setThanks(true))} />}
            </Modal>
        </section>
    );
}

function RateForm({ job, onClose, onDone }: { job: JobToRate; onClose: () => void; onDone: () => void }) {
    const [stars, setStars] = useState(0);
    const [comment, setComment] = useState("");
    const { pending, error, run } = useAction();

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => rateJob({ source: job.source, id: job.id, stars, comment: comment.trim() || null }), onDone);
            }}
        >
            <div className="space-y-5 p-6">
                <StarInput value={stars} onChange={setStars} />
                <Field label="Comment" htmlFor="comment" hint="Optional — what went well, what can we do better?">
                    <textarea id="comment" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <DialogFooter label="Send rating" pending={pending} error={error} disabled={stars === 0} onClose={onClose} />
        </form>
    );
}
