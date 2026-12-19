"use client";
/**
 * File: features/assistant/components/chat-panel.tsx
 * Purpose: The residents' chat (Step 44): messages, the answer as it is written, earlier conversations, "Talk to the office".
 *          The CONFIRM CARD shows only the details the API made from the prepared action — never the assistant's own words — and works for 15
 *          minutes. Texts are shown as plain text (no HTML, no links from the model).
 */
import { useEffect, useRef, useState } from "react";
import { Bot, Check, Clock, Headset, Loader2, MessageSquarePlus, Send, X } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import type { TextKey } from "@/i18n";
import { useLocale, useT } from "@/i18n/provider";
import { formatDateIn } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { askOffice, confirmAction, declineAction, readConversation } from "../actions";
import { readEvents } from "../stream";
import type { ActionCard, ChatAnswer, ChatMessage, ChatState } from "../types";

type Line = Pick<ChatMessage, "role" | "text"> & { id: string };
const KNOWN_TOOLS = ["create_work_request", "book_facility", "order_service", "talk_to_office"];

export default function ChatPanel({ state }: { state: ChatState }) {
    const t = useT();
    const locale = useLocale();
    const [conversationId, setConversationId] = useState<string | null>(null);
    const [lines, setLines] = useState<Line[]>([]);
    const [card, setCard] = useState<ActionCard | null>(null);
    const [text, setText] = useState("");
    const [writing, setWriting] = useState<string | null>(null); // the answer so far; null = nobody writes
    const [problem, setProblem] = useState<string | null>(null);
    const [office, setOffice] = useState(false);
    const { pending, error, setError, run } = useAction();
    const end = useRef<HTMLDivElement>(null);
    const add = (role: Line["role"], words: string) => setLines((l) => [...l, { id: crypto.randomUUID(), role, text: words }]);

    // Braces on purpose: newer browsers return a Promise from scrollIntoView(), and an effect may only return a clean-up function
    useEffect(() => {
        void end.current?.scrollIntoView({ block: "end" });
    }, [lines, writing, card]);

    async function send(message: string) {
        const words = message.trim();
        if (!words || writing !== null) return;
        setText("");
        setProblem(null);
        setCard(null);
        add("RESIDENT", words);
        setWriting("");
        try {
            const res = await fetch("/api/assistant/messages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ conversationId, text: words }) });
            if (!res.ok || !res.body) throw new Error();
            await readEvents(res.body, (e) => {
                if (e.type === "text") setWriting((w) => (w ?? "") + String(e.data));
                else if (e.type === "error") setProblem((e.data as { message: string }).message);
                else if (e.type === "done") {
                    const answer = e.data as ChatAnswer;
                    setConversationId(answer.conversationId);
                    add("ASSISTANT", answer.text);
                    setCard(answer.action);
                }
            });
        } catch {
            setProblem(t("chat.failed"));
        }
        setWriting(null);
    }

    const open = (id: string) =>
        run(async () => {
            const data = await readConversation(id);
            return data ? { ok: true as const, data } : { ok: false as const, error: t("chat.failed") };
        }, (c) => {
            setConversationId(c.id);
            setLines(c.messages);
            setCard(c.action);
            setProblem(null);
        });

    const fresh = () => {
        setConversationId(null);
        setLines([]);
        setCard(null);
        setProblem(null);
    };

    return (
        <div className="mx-auto flex h-[calc(100dvh-13rem)] min-h-96 w-full max-w-3xl flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card">
            {/* ---------- Header ---------- */}
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                <Bot className="size-5 text-primary-600" />
                <p className="font-semibold text-ink">{t("chat.title")}</p>
                <span className="ms-auto flex gap-1">
                    {state.canAskOffice && (
                        <button type="button" onClick={() => (setError(null), setOffice(true))} className="inline-flex h-9 items-center gap-2 rounded-control px-3 text-small font-medium text-primary-700 hover:bg-primary-50">
                            <Headset className="size-4" /> {t("chat.office")}
                        </button>
                    )}
                    {lines.length > 0 && (
                        <button type="button" onClick={fresh} aria-label={t("chat.new")} title={t("chat.new")} className="grid size-9 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                            <MessageSquarePlus className="size-4" />
                        </button>
                    )}
                </span>
            </div>

            {/* ---------- Messages ---------- */}
            <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-4">
                {lines.length === 0 && (
                    <div className="space-y-4">
                        {/* What happens with the messages: shown until the resident writes the first one */}
                        <p className="rounded-control border border-border bg-bg p-3 text-small text-ink-2">{t("chat.notice")}</p>
                        <div className="flex flex-wrap gap-2">
                            {(["chat.try1", "chat.try2", "chat.try3"] as const).map((k) => (
                                <button key={k} type="button" onClick={() => void send(t(k))} className="rounded-full border border-border px-3 py-1.5 text-small text-ink-2 hover:border-primary-500">
                                    {t(k)}
                                </button>
                            ))}
                        </div>
                        {state.conversations.length > 0 && (
                            <div>
                                <p className="mb-2 text-small font-medium text-ink-2">{t("chat.earlier")}</p>
                                <ul className="divide-y divide-border rounded-control border border-border">
                                    {state.conversations.map((c) => (
                                        <li key={c.id}>
                                            <button type="button" onClick={() => open(c.id)} className="flex w-full items-center gap-3 px-3 py-2 text-start text-small hover:bg-bg">
                                                <span dir="auto" className="min-w-0 flex-1 truncate text-ink">{c.title || "…"}</span>
                                                <span className="text-caption text-ink-3">{formatDateIn(locale, c.lastMessageAt)}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
                {lines.map((l) => (
                    <Bubble key={l.id} role={l.role} text={l.text} />
                ))}
                {writing !== null && (writing ? <Bubble role="ASSISTANT" text={writing} /> : <p className="flex items-center gap-2 text-small text-ink-3"><Loader2 className="size-4 animate-spin" /> {t("chat.thinking")}</p>)}

                {/* ---------- Confirm card: details from the server ---------- */}
                {card && (
                    <div className="max-w-md rounded-card border-2 border-primary-500 bg-primary-50/50 p-4">
                        <p className="font-semibold text-ink">{t(`chat.action.${KNOWN_TOOLS.includes(card.tool) ? card.tool : "other"}` as TextKey)}</p>
                        <dl className="mt-3 space-y-2 text-small">
                            {card.details.map((d) => (
                                <div key={d.label}>
                                    <dt className="text-caption text-ink-3">{t(`chat.detail.${d.label}`)}</dt>
                                    <dd dir="auto" className="whitespace-pre-line text-ink">{d.label === "date" ? formatDateIn(locale, d.value) : d.label === "price" && d.value === "0" ? t("common.free") : d.value}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="mt-3 flex items-center gap-1 text-caption text-ink-3">
                            <Clock className="size-3.5" /> {t("chat.expires")}
                        </p>
                        <div className="mt-3 flex gap-2">
                            <button
                                type="button"
                                disabled={pending || !conversationId}
                                onClick={() => run(() => confirmAction(conversationId!, card.id), (d) => (setCard(null), add("SYSTEM", d.text)))}
                                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-control bg-primary-600 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                            >
                                {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {t("common.confirm")}
                            </button>
                            <button type="button" disabled={pending} onClick={() => run(() => declineAction(conversationId!, card.id), () => setCard(null))} className="inline-flex h-11 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2">
                                <X className="size-4" /> {t("common.cancel")}
                            </button>
                        </div>
                    </div>
                )}
                {(problem ?? (office ? null : error)) && (
                    <p role="alert" className="rounded-control border border-danger-line bg-danger-soft p-3 text-small text-danger-ink">
                        {problem ?? error}
                    </p>
                )}
                <div ref={end} />
            </div>

            {/* ---------- Write ---------- */}
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    void send(text);
                }}
                className="flex gap-2 border-t border-border p-3"
            >
                <textarea
                    dir={text ? "auto" : undefined} // empty: the placeholder follows the app's language
                    rows={1}
                    aria-label={t("chat.placeholder")}
                    placeholder={t("chat.placeholder")}
                    value={text}
                    maxLength={2000}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                        // Enter sends, Shift + Enter = new line (not while an Arabic / other keyboard composes)
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            void send(text);
                        }
                    }}
                    className={cn(inputClass, "max-h-32 min-h-11 resize-none py-2.5")}
                />
                <button type="submit" aria-label={t("chat.send")} disabled={!text.trim() || writing !== null} className="grid size-11 shrink-0 place-items-center rounded-control bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60">
                    <Send className="size-5 rtl:-scale-x-100" />
                </button>
            </form>

            <Modal open={office} onClose={() => setOffice(false)} icon={Headset} title={t("chat.office")} className="max-w-lg">
                <OfficeForm
                    initial={lines.findLast((l) => l.role === "RESIDENT")?.text ?? ""}
                    pending={pending}
                    error={error}
                    onSend={(words) =>
                        run(() => askOffice(conversationId, words), (d) => {
                            setConversationId(d.conversationId);
                            add("RESIDENT", words);
                            add("SYSTEM", d.text);
                            setOffice(false);
                        })
                    }
                />
            </Modal>
        </div>
    );
}

function Bubble({ role, text }: { role: Line["role"]; text: string }) {
    if (role === "SYSTEM") return <p dir="auto" className="mx-auto w-fit rounded-full bg-success-soft px-4 py-1.5 text-center text-small text-success-ink">{text}</p>;
    return (
        <p dir="auto" className={cn("w-fit max-w-[85%] rounded-card px-4 py-2.5 break-words whitespace-pre-wrap", role === "RESIDENT" ? "ms-auto bg-primary-600 text-white" : "bg-bg text-ink")}>
            {text}
        </p>
    );
}

function OfficeForm({ initial, pending, error, onSend }: { initial: string; pending: boolean; error: string | null; onSend: (text: string) => void }) {
    const t = useT();
    const [words, setWords] = useState(initial);
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                onSend(words.trim());
            }}
            className="space-y-4 p-6"
        >
            <p className="text-small text-ink-2">{t("chat.officeText")}</p>
            <textarea dir="auto" rows={5} autoFocus aria-label={t("chat.office")} value={words} maxLength={2000} onChange={(e) => setWords(e.target.value)} className={cn(inputClass, "py-2")} />
            {error && <p role="alert" className="text-small text-danger">{error}</p>}
            <button type="submit" disabled={pending || words.trim().length < 10} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-control bg-primary-600 font-medium text-white disabled:opacity-60">
                {pending && <Loader2 className="size-4 animate-spin" />} {t("chat.send")}
            </button>
        </form>
    );
}
