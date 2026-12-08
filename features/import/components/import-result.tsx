"use client";
/**
 * File: features/import/components/import-result.tsx
 * Purpose: End of the import wizard — what the import did: created / skipped counts and the REAL codes the API
 *          gave (e.g. "EMP-0011 … EMP-0020"), with a link to the imported list. Also shows a failed or expired
 *          import (opened from the history) with the reason.
 */
import Link from "next/link";
import { CircleCheckBig, CircleX, Clock } from "lucide-react";
import type { ImportEntityInfo } from "../entities";
import type { ImportJob } from "../types";

type ImportResultProps = { job: ImportJob; info: ImportEntityInfo; onAnother: () => void };

// "EMP-0011 … EMP-0020" for many codes, all of them for a few
function codesText(codes: string[]) {
    if (codes.length <= 6) return codes.join(", ");
    return `${codes[0]} … ${codes[codes.length - 1]}`;
}

export default function ImportResult({ job, info, onAnother }: ImportResultProps) {
    const imported = job.status === "IMPORTED";
    const Icon = imported ? CircleCheckBig : job.status === "EXPIRED" ? Clock : CircleX;

    return (
        <div className="rounded-card border border-border bg-surface p-8 text-center shadow-card">
            <span className={`mx-auto mb-4 grid size-14 place-items-center rounded-full ${imported ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>
                <Icon className="size-7" />
            </span>

            {/* ---------- Imported ---------- */}
            {imported && (
                <>
                    <h2 className="text-h2 font-bold text-ink">
                        Imported {job.createdCount} {info.listLabel}
                    </h2>
                    {job.skippedCount > 0 && <p className="mt-1 text-ink-2">{job.skippedCount} row(s) with errors were skipped.</p>}
                    {job.createdCodes.length > 0 && (
                        <p className="mt-3 text-small text-ink-2">
                            {info.codeLabel ? `${info.codeLabel}s` : "Created"}: <span className="font-semibold text-ink">{codesText(job.createdCodes)}</span>
                        </p>
                    )}
                </>
            )}

            {/* ---------- Failed / expired ---------- */}
            {!imported && (
                <>
                    <h2 className="text-h2 font-bold text-ink">{job.status === "EXPIRED" ? "This preview expired" : "Nothing was imported"}</h2>
                    <p className="mx-auto mt-2 max-w-xl text-ink-2">{job.failureMessage ?? "Previews are kept for 1 hour. Upload the file again to check it with the current data."}</p>
                </>
            )}

            {/* ---------- Footer ---------- */}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={onAnother} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    {imported ? "Import another file" : "Upload again"}
                </button>
                {imported && (
                    <Link href={info.listHref} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                        View {info.listLabel}
                    </Link>
                )}
            </div>
        </div>
    );
}
