"use client";
/**
 * File: features/communication/components/my-announcement-card.tsx
 * Purpose: One announcement on the residents' Welcome home (Step 42): image, "Important" / "Pinned", the text and "Mark as read". Also
 *          MarkMessageRead: opening a message in the inbox marks it as read.
 */
import { useEffect, useRef } from "react";
import { Check, CheckCheck, Loader2, Pin } from "lucide-react";
import Badge from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { markAnnouncementRead, markMessageRead } from "../actions";
import { myImageUrl } from "../paths";
import type { MyAnnouncement } from "../types";
import { useAction } from "../use-action";
import RichText from "./rich-text";
import { Tx, useTr } from "@/i18n/tx";

export default function MyAnnouncementCard({ announcement: a }: { announcement: MyAnnouncement }) {
    const tr = useTr();
    const { pending, error, run } = useAction();
    const important = a.priority === "IMPORTANT";

    return (
        <article className={cn("overflow-hidden rounded-card border bg-surface shadow-card", important ? "border-danger-line" : "border-border")}>
            {a.hasImage && (
                // eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly)
                <img src={myImageUrl("announcements", a.id)} alt="" loading="lazy" className="h-40 w-full object-cover" />
            )}
            <div className="space-y-3 p-5">
                <div className="flex flex-wrap items-center gap-2">
                    {/* A dot until it is read */}
                    {!a.read && <span className="size-2 rounded-full bg-primary-600" title={tr("New")} />}
                    <h3 dir="auto" className="text-h3 font-semibold text-ink">
                        {a.title}
                    </h3>
                    {important && <Badge tone="danger">Important</Badge>}
                    {a.pinned && (
                        <Badge tone="primary">
                            <Pin className="size-3" /> <Tx>Pinned</Tx>
                        </Badge>
                    )}
                </div>
                <RichText text={a.body} />
                <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-ink-3">
                    <span><Tx>{formatDate(a.startsOn)}</Tx></span>
                    {a.read ? (
                        <span className="flex items-center gap-1">
                            <CheckCheck className="size-4" /> <Tx>Read</Tx>
                        </span>
                    ) : (
                        <button type="button" onClick={() => run(() => markAnnouncementRead(a.id))} disabled={pending} className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border px-3 font-medium text-primary-600 hover:bg-primary-50 disabled:opacity-60">
                            {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} <Tx>Mark as read</Tx>
                        </button>
                    )}
                </div>
                {error && (
                    <p role="alert" className="text-small text-danger">
                        <Tx>{error}</Tx>
                    </p>
                )}
            </div>
        </article>
    );
}

// Renders nothing: tells the API once that the message is open
export function MarkMessageRead({ id }: { id: string }) {
    const sent = useRef(false);
    useEffect(() => {
        if (sent.current) return;
        sent.current = true;
        void markMessageRead(id);
    }, [id]);
    return null;
}
