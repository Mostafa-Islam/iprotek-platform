"use client";
/**
 * File: features/whatsapp/components/conversation-view.tsx
 * Purpose: One WhatsApp conversation for the office (Step 44): messages, photos, the requests made, and a reply box while WhatsApp's 24-hour
 *          window is open. Replying stops the automatic answers for two hours.
 */
import { useState } from "react";
import Link from "next/link";
import { CheckCheck, Loader2, Send } from "lucide-react";
import Badge from "@/components/ui/badge";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { markHandled, replyToContact } from "../actions";
import type { ConversationDetail } from "../types";
import { STATUS_LABEL } from "./log-table";

export default function ConversationView({ contact: c, canEdit }: { contact: ConversationDetail; canEdit: boolean }) {
    const [text, setText] = useState("");
    const { pending, error, run } = useAction();
    return (
        <div className="mx-auto max-w-3xl overflow-hidden rounded-card border border-border bg-surface shadow-card">
            <header className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
                <div>
                    <h1 className="text-h3 font-semibold text-ink">{c.name ?? c.profileName ?? "Unknown number"}</h1>
                    <p className="text-caption text-ink-3">
                        <span dir="ltr">{c.phone}</span>
                        {c.place && ` · ${c.place}`}
                    </p>
                </div>
                {c.kind === "unknown" && <Badge tone="warning">Not in our records</Badge>}
                <span className="ms-auto flex items-center gap-2">
                    {c.residentId && (
                        <Link href={`/users/${c.residentId}`} className="text-small font-medium text-primary-600 hover:underline">
                            Resident page
                        </Link>
                    )}
                    {c.needsReply && canEdit && (
                        <button type="button" disabled={pending} onClick={() => run(() => markHandled(c.id))} className="inline-flex h-8 items-center gap-2 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg">
                            <CheckCheck className="size-4" /> Handled
                        </button>
                    )}
                </span>
            </header>

            {/* ---------- Messages ---------- */}
            <ul className="max-h-[60vh] space-y-3 overflow-y-auto bg-bg/50 p-5">
                {c.messages.map((m) => (
                    <li key={m.id} className={cn("w-fit max-w-[85%]", m.direction === "OUT" && "ms-auto")}>
                        <div className={cn("rounded-card px-4 py-2.5", m.direction === "OUT" ? "bg-primary-600 text-white" : "border border-border bg-surface text-ink")}>
                            {m.hasPhoto && (
                                // eslint-disable-next-line @next/next/no-img-element -- private, proxied image
                                <img src={`/api/files/whatsapp/${c.id}/${m.id}`} alt="Photo sent on WhatsApp" loading="lazy" className="mb-2 max-h-64 rounded-control" />
                            )}
                            <p dir="auto" className="break-words whitespace-pre-wrap">{m.body}</p>
                            {m.buttons.length > 0 && <p className="mt-2 text-caption opacity-80">[{m.buttons.map((b) => b.title).join("] [")}]</p>}
                        </div>
                        <p className={cn("mt-1 flex flex-wrap gap-2 text-caption text-ink-3", m.direction === "OUT" && "justify-end")}>
                            <FormattedDate value={m.createdAt} time />
                            {m.direction === "OUT" && <span>{m.sentByName ?? "Automatic"} · {STATUS_LABEL[m.status]}</span>}
                            {m.error && <span className="text-danger">{m.error}</span>}
                            {m.workRequestId && (
                                <Link href={`/work-requests/${m.workRequestId}`} className="font-medium text-primary-600 hover:underline">
                                    {m.workRequestCode ?? "Work request"}
                                </Link>
                            )}
                        </p>
                    </li>
                ))}
            </ul>

            {/* ---------- Reply ---------- */}
            {canEdit &&
                (c.canReplyUntil ? (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            run(() => replyToContact(c.id, text.trim()), () => setText(""));
                        }}
                        className="space-y-2 border-t border-border p-4"
                    >
                        <textarea dir="auto" rows={3} aria-label="Reply" placeholder="Write your answer…" value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} className={cn(inputClass, "py-2")} />
                        <div className="flex flex-wrap items-center gap-3">
                            <p className="text-caption text-ink-3">
                                You can answer until <FormattedDate value={c.canReplyUntil} time />
                            </p>
                            {error && <p role="alert" className="text-small text-danger">{error}</p>}
                            <button type="submit" disabled={pending || !text.trim()} className="ms-auto inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                                {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4 rtl:-scale-x-100" />} Send
                            </button>
                        </div>
                    </form>
                ) : (
                    <p className="border-t border-border p-4 text-small text-ink-3">WhatsApp allows free messages only within 24 hours of their last message. Call them, or wait until they write again.</p>
                ))}
        </div>
    );
}
