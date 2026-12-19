"use client";
/**
 * File: features/assistant/components/knowledge-panel.tsx
 * Purpose: What the assistant may answer from (office, Step 44): questions with answers, and documents (PDF / text). A document shows the
 *          beginning of the text that was read from it, so the office can see whether it worked.
 */
import { useState } from "react";
import { BookOpenText, Download, FileText, Loader2, MessageCircleQuestion, Pencil, Plus, Trash2, Upload } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DialogFooter from "@/components/ui/dialog-footer";
import EmptyState from "@/components/ui/empty-state";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { deleteKnowledge, saveFaq, saveFileDetails, uploadKnowledge } from "../actions";
import type { KnowledgeEntry } from "../types";

type Editing = { kind: "FAQ" | "FILE"; entry?: KnowledgeEntry };

export default function KnowledgePanel({ entries, canEdit }: { entries: KnowledgeEntry[]; canEdit: boolean }) {
    const [editing, setEditing] = useState<Editing | null>(null);
    const [removing, setRemoving] = useState<KnowledgeEntry | null>(null);
    const { pending, error, setError, run } = useAction();

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-small text-ink-3">The assistant answers questions about the building only from these texts. Don&apos;t add names, phone numbers of residents or other personal data.</p>
                {canEdit && (
                    <span className="ms-auto flex gap-2">
                        <button type="button" onClick={() => setEditing({ kind: "FILE" })} className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                            <Upload className="size-4" /> Upload Document
                        </button>
                        <button type="button" onClick={() => setEditing({ kind: "FAQ" })} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                            <Plus className="size-4" /> Add Question
                        </button>
                    </span>
                )}
            </div>
            {entries.length === 0 && <EmptyState icon={BookOpenText} title="No knowledge yet" description="Add the questions residents ask most, and the building rules as a PDF." />}
            <ul className="space-y-3">
                {entries.map((k) => (
                    <li key={k.id} className="flex gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
                        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-primary-50 text-primary-600">{k.kind === "FAQ" ? <MessageCircleQuestion className="size-5" /> : <FileText className="size-5" />}</span>
                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <p dir="auto" className="font-semibold text-ink">{k.title}</p>
                                {k.status === "INACTIVE" && <Badge tone="warning">Not used</Badge>}
                                {k.kind === "FILE" && <Badge>{k.pieces} pieces</Badge>}
                            </div>
                            <p dir="auto" className="line-clamp-4 text-small whitespace-pre-line text-ink-2">{k.answer ?? k.preview}</p>
                            {k.fileName && <p className="text-caption text-ink-3">{k.fileName}</p>}
                        </div>
                        <RowMenu
                            items={[
                                { label: "Download", icon: Download, hidden: k.kind !== "FILE", onSelect: () => window.open(`/api/files/assistant/${k.id}?download=1`) },
                                { label: "Edit", icon: Pencil, hidden: !canEdit, onSelect: () => setEditing({ kind: k.kind, entry: k }) },
                                { label: "Delete", icon: Trash2, danger: true, hidden: !canEdit, onSelect: () => (setError(null), setRemoving(k)) },
                            ]}
                        />
                    </li>
                ))}
            </ul>

            <Modal open={editing?.kind === "FAQ"} onClose={() => setEditing(null)} icon={MessageCircleQuestion} title={editing?.entry ? "Edit Question" : "Add Question"} className="max-w-2xl">
                <FaqForm entry={editing?.entry} onClose={() => setEditing(null)} />
            </Modal>
            <Modal open={editing?.kind === "FILE"} onClose={() => setEditing(null)} icon={FileText} title={editing?.entry ? "Edit Document" : "Upload Document"} className="max-w-lg">
                <FileForm entry={editing?.entry} onClose={() => setEditing(null)} />
            </Modal>
            <ConfirmDialog open={!!removing} title={`Delete "${removing?.title ?? ""}"?`} message="The assistant forgets it at once." confirmLabel="Delete" pending={pending} error={error} onClose={() => setRemoving(null)} onConfirm={() => removing && run(() => deleteKnowledge(removing.id), () => setRemoving(null))} />
        </div>
    );
}

function StatusSelect({ value, onChange }: { value: "ACTIVE" | "INACTIVE"; onChange: (v: "ACTIVE" | "INACTIVE") => void }) {
    return (
        <Field label="Use it for answers" htmlFor="status">
            <select id="status" value={value} onChange={(e) => onChange(e.target.value as "ACTIVE" | "INACTIVE")} className={cn(inputClass, "h-10")}>
                <option value="ACTIVE">Yes</option>
                <option value="INACTIVE">No</option>
            </select>
        </Field>
    );
}

function FaqForm({ entry, onClose }: { entry?: KnowledgeEntry; onClose: () => void }) {
    const [question, setQuestion] = useState(entry?.title ?? "");
    const [answer, setAnswer] = useState(entry?.answer ?? "");
    const [status, setStatus] = useState(entry?.status ?? "ACTIVE");
    const { pending, error, run } = useAction();
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => saveFaq(entry?.id, { question, answer, status }), onClose);
            }}
        >
            <div className="space-y-4 p-6">
                <Field label="Question" htmlFor="question" required hint="As a resident would ask it — in English or Arabic">
                    <input id="question" dir="auto" value={question} maxLength={300} onChange={(e) => setQuestion(e.target.value)} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Answer" htmlFor="answer" required>
                    <textarea id="answer" dir="auto" rows={7} value={answer} maxLength={10_000} onChange={(e) => setAnswer(e.target.value)} className={cn(inputClass, "py-2")} />
                </Field>
                <StatusSelect value={status} onChange={setStatus} />
            </div>
            <DialogFooter label="Save" pending={pending} error={error} disabled={question.trim().length < 5 || answer.trim().length < 2} onClose={onClose} />
        </form>
    );
}

function FileForm({ entry, onClose }: { entry?: KnowledgeEntry; onClose: () => void }) {
    const [title, setTitle] = useState(entry?.title ?? "");
    const [status, setStatus] = useState(entry?.status ?? "ACTIVE");
    const [file, setFile] = useState<File | null>(null);
    const { pending, error, run } = useAction();
    const submit = () => {
        if (entry) return run(() => saveFileDetails(entry.id, { title, status }), onClose);
        const form = new FormData();
        form.append("file", file!, file!.name);
        form.append("title", title);
        run(() => uploadKnowledge(form), onClose);
    };
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                submit();
            }}
        >
            <div className="space-y-4 p-6">
                {!entry && (
                    <Field label="File" htmlFor="file" required hint="PDF or text (UTF-8), at most 10 MB. A scanned PDF has no text and can't be used">
                        <input id="file" type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-small" />
                    </Field>
                )}
                <Field label="Title" htmlFor="title" hint={entry ? undefined : "Empty = the file name"}>
                    <input id="title" dir="auto" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} className={cn(inputClass, "h-10")} />
                </Field>
                {entry && <StatusSelect value={status} onChange={setStatus} />}
                {pending && !entry && <p className="flex items-center gap-2 text-small text-ink-3"><Loader2 className="size-4 animate-spin" /> Reading the document…</p>}
            </div>
            <DialogFooter label={entry ? "Save" : "Upload"} pending={pending} error={error} disabled={entry ? title.trim().length < 2 : !file} onClose={onClose} />
        </form>
    );
}
