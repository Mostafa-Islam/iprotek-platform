"use client";
/**
 * File: features/import/components/import-wizard.tsx
 * Purpose: Bulk import wizard (Settings → Import), TimeTec style:
 *          1) choose what to import + "Download template" (the company's codes in the dropdowns)
 *          2) upload the filled .xlsx → the API checks every row with the same rules as the forms, nothing saved
 *          3) review (ImportReview) → "Import all" / "Import valid rows only" → result (ImportResult).
 *          The preview is kept by the API for 1 hour; the import uses those rows (no second upload).
 */
import { useState, useTransition } from "react";
import { Boxes, Check, DoorOpen, Download, FileSpreadsheet, HardHat, Package, Truck, Users, type LucideIcon } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import FileDrop from "@/components/ui/form/file-drop";
import { cn } from "@/lib/utils";
import { commitImport, previewImport } from "../actions";
import { IMPORT_ENTITY_INFO, templateHref } from "../entities";
import type { ImportEntity, ImportEntityKey, ImportJob } from "../types";
import ImportResult from "./import-result";
import ImportReview from "./import-review";

// Card icon per entity
const ICONS: Record<ImportEntityKey, LucideIcon> = { units: DoorOpen, residents: Users, staff: HardHat, assets: Boxes, vendors: Truck, parts: Package };

const STEPS = ["Download template", "Upload file", "Review & import"];

type ImportWizardProps = {
    entities: ImportEntity[]; // the ones the user may import (permission + module)
    initialEntity?: ImportEntityKey; // ?entity= (from a list page's "Import" button)
    initialJob?: ImportJob; // ?job= (continue a preview from the history)
};

export default function ImportWizard({ entities, initialEntity, initialJob }: ImportWizardProps) {
    const [entity, setEntity] = useState<ImportEntityKey | null>(initialJob?.entity ?? initialEntity ?? null);
    const [job, setJob] = useState<ImportJob | null>(initialJob ?? null);
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [confirm, setConfirm] = useState<"all" | "valid-only" | null>(null);
    const [pending, startTransition] = useTransition();

    const selected = entities.find((e) => e.key === entity) ?? null;
    const info = entity ? IMPORT_ENTITY_INFO[entity] : null;
    const step = job ? 3 : selected ? 2 : 1;

    // Back to step 2 with the same entity (a new file)
    const uploadAgain = () => {
        setJob(null);
        setFiles([]);
        setError(null);
    };

    // Step 2 → the API checks the file (nothing saved)
    const upload = () =>
        startTransition(async () => {
            if (!entity || !files[0]) return;
            setError(null);
            const form = new FormData();
            form.append("file", files[0]);
            const result = await previewImport(entity, form);
            if (!result.ok) return setError(result.error);
            setJob(result.data);
            setFiles([]);
        });

    // Step 3 → import (after the confirm dialog)
    const runImport = (mode: "all" | "valid-only") =>
        startTransition(async () => {
            if (!job) return;
            const result = await commitImport(job.id, mode);
            setConfirm(null);
            if (!result.ok) {
                // A row fails now (data changed since the preview) → the API marked the import FAILED
                setJob({ ...job, status: "FAILED", failureMessage: result.error });
                return;
            }
            setJob(result.data);
        });

    const importCount = confirm === "valid-only" ? job?.validRows : job?.totalRows;

    return (
        <div className="space-y-6">
            {/* ---------- Steps ---------- */}
            <ol className="flex flex-wrap items-center gap-3">
                {STEPS.map((label, i) => {
                    const n = i + 1;
                    const done = n < step || job?.status === "IMPORTED";
                    return (
                        <li key={label} className="flex items-center gap-2">
                            <span
                                className={cn(
                                    "grid size-7 place-items-center rounded-full text-small font-semibold",
                                    done ? "bg-success text-white" : n === step ? "bg-primary-600 text-white" : "bg-bg text-ink-3"
                                )}
                            >
                                {done ? <Check className="size-4" /> : n}
                            </span>
                            <span className={cn("font-medium", n === step ? "text-ink" : "text-ink-3")}>{label}</span>
                            {n < STEPS.length && <span className="mx-1 h-px w-8 bg-border" />}
                        </li>
                    );
                })}
            </ol>

            {/* ---------- Step 1: what to import ---------- */}
            {!job && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {entities.map((e) => {
                        const Icon = ICONS[e.key];
                        const active = e.key === entity;
                        return (
                            <div
                                key={e.key}
                                className={cn(
                                    "flex flex-col rounded-card border bg-surface p-5 shadow-card transition-colors",
                                    active ? "border-primary-500 ring-2 ring-primary-100" : "border-border"
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="grid size-10 place-items-center rounded-control bg-primary-50 text-primary-600">
                                        <Icon className="size-5" />
                                    </span>
                                    <p className="text-h3 font-semibold text-ink">{e.label}</p>
                                </div>
                                <p className="mt-2 flex-1 text-small text-ink-2">{IMPORT_ENTITY_INFO[e.key].description}</p>
                                <p className="mt-2 text-caption text-ink-3">
                                    {e.columns.length} columns · required: {e.columns.filter((c) => c.required).map((c) => c.header).join(", ")}
                                </p>
                                <div className="mt-4 flex gap-2">
                                    <a href={templateHref(e.key)} download className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-3 font-medium text-ink-2 hover:bg-bg">
                                        <Download className="size-4" />
                                        Download template
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEntity(e.key);
                                            setFiles([]);
                                            setError(null);
                                        }}
                                        className={cn(
                                            "h-9 rounded-control px-3 font-medium",
                                            active ? "bg-primary-600 text-white" : "border border-primary-500 text-primary-700 hover:bg-primary-50"
                                        )}
                                    >
                                        {active ? "Selected" : "Select"}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ---------- Step 2: upload ---------- */}
            {!job && selected && (
                <div className="rounded-card border border-border bg-surface p-6 shadow-card">
                    <h2 className="text-h3 font-semibold text-ink">Upload the {selected.label.toLowerCase()} file</h2>
                    <p className="mt-1 text-small text-ink-2">
                        Fill in the template&apos;s &quot;Data&quot; sheet and upload it. Every row is checked with the same rules as the forms — nothing is saved until you import.
                    </p>
                    <div className="mt-4">
                        <FileDrop
                            icon={FileSpreadsheet}
                            title="Upload the filled template"
                            hint="Excel .xlsx · max 5 MB · up to 2,000 rows"
                            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                            value={files}
                            onChange={setFiles}
                            multiple={false}
                        />
                    </div>
                    {error && (
                        <p role="alert" className="mt-3 text-small font-medium text-danger">
                            {error}
                        </p>
                    )}
                    <div className="mt-4 flex justify-end">
                        <button
                            type="button"
                            onClick={upload}
                            disabled={pending || files.length === 0}
                            className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                        >
                            {pending ? "Checking rows…" : "Check file"}
                        </button>
                    </div>
                </div>
            )}

            {/* ---------- Step 3: review, then the result ---------- */}
            {job && info && job.status === "PREVIEW" && (
                <ImportReview job={job} codeLabel={info.codeLabel} pending={pending} onImport={setConfirm} onUploadAgain={uploadAgain} />
            )}
            {job && info && job.status !== "PREVIEW" && <ImportResult job={job} info={info} onAnother={uploadAgain} />}

            {/* Confirm before saving */}
            <ConfirmDialog
                open={!!confirm}
                title={`Import ${job?.label.toLowerCase() ?? ""}`}
                message={
                    <>
                        Create <span className="font-semibold text-ink">{importCount}</span> {info?.listLabel} from <span className="font-semibold text-ink">{job?.fileName}</span>?
                        {confirm === "valid-only" && ` ${job?.errorRows} row(s) with errors will be skipped.`} Everything is saved together — if a row fails now, nothing is imported.
                    </>
                }
                confirmLabel="Import"
                pending={pending}
                onConfirm={() => confirm && runImport(confirm)}
                onClose={() => setConfirm(null)}
            />
        </div>
    );
}
