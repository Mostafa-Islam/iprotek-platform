"use client";
/**
 * File: features/whatsapp/components/dev-simulator.tsx
 * Purpose: /dev/whatsapp (development only, Step 44): plays the phone. Type a number of a resident or staff member, write, press the buttons,
 *          send a photo — the message goes the same way as a real one after the webhook.
 */
import { useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { simulateIncoming } from "../actions";
import type { DevAnswer } from "../types";

export default function DevSimulator() {
    const [phone, setPhone] = useState("+974 55123456");
    const [text, setText] = useState("Hi");
    const [messages, setMessages] = useState<DevAnswer["messages"]>([]);
    const photo = useRef<HTMLInputElement>(null);
    const { pending, error, run } = useAction();

    const send = (more: { text?: string; buttonId?: string }) => {
        const form = new FormData();
        form.append("phone", phone);
        if (more.text) form.append("text", more.text);
        if (more.buttonId) form.append("buttonId", more.buttonId);
        const file = photo.current?.files?.[0];
        if (file && !more.buttonId) form.append("photo", file, file.name);
        run(() => simulateIncoming(form), (d) => {
            setMessages(d.messages);
            setText("");
            if (photo.current) photo.current.value = "";
        });
    };
    const last = messages.at(-1);

    return (
        <div className="mx-auto max-w-lg space-y-4">
            <Field label="Phone number" htmlFor="phone" hint="A resident's or staff member's number, or any other to play a stranger">
                <input id="phone" dir="ltr" value={phone} onChange={(e) => (setPhone(e.target.value), setMessages([]))} className={cn(inputClass, "h-10")} />
            </Field>
            <ul className="min-h-64 space-y-2 rounded-card border border-border bg-teal-soft/40 p-4">
                {messages.map((m) => (
                    <li key={m.id} className={cn("w-fit max-w-[85%] rounded-card px-3 py-2 text-small shadow-card", m.direction === "IN" ? "ms-auto bg-success-soft" : "bg-surface")}>
                        <p dir="auto" className="whitespace-pre-wrap">{m.kind === "image" && "📷 "}{m.body}</p>
                        {m === last && m.buttons.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                                {m.buttons.map((b) => (
                                    <button key={b.id} type="button" disabled={pending} onClick={() => send({ buttonId: b.id })} className="rounded-full border border-primary-500 px-3 py-1 text-primary-700">
                                        {b.title}
                                    </button>
                                ))}
                            </div>
                        )}
                    </li>
                ))}
            </ul>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    send({ text });
                }}
                className="space-y-2"
            >
                <div className="flex gap-2">
                    <input aria-label="Message" dir="auto" value={text} onChange={(e) => setText(e.target.value)} className={cn(inputClass, "h-11")} />
                    <button type="submit" disabled={pending} aria-label="Send" className="grid size-11 shrink-0 place-items-center rounded-control bg-primary-600 text-white disabled:opacity-60">
                        {pending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
                    </button>
                </div>
                <input ref={photo} type="file" aria-label="Photo" accept="image/jpeg,image/png,image/webp" className="block text-small" />
                {error && <p role="alert" className="text-small text-danger">{error}</p>}
            </form>
        </div>
    );
}
