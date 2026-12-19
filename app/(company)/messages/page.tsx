/**
 * File: app/(company)/messages/page.tsx
 * URL: /messages
 * Purpose: The residents' "Messages" inbox (Communication module, community.view, Step 42): newsletters and memos sent to them, the
 *          newest first; unread ones stand out. Logins that aren't a current resident get a short note.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { Inbox, Paperclip } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import { getMyMessages } from "@/features/communication/data";
import { NEWSLETTER_KIND_LABEL } from "@/features/communication/types";
import { formatDateTime } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { Tx } from "@/i18n/tx";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function MessagesPage() {
    return (
        <>
            <PageHeader title="Messages" description="Newsletters and memos from your building's management" />
            <Suspense fallback={<p className="text-ink-3"><Tx>Loading your messages…</Tx></p>}>
                <MessagesContent />
            </Suspense>
        </>
    );
}

async function MessagesContent() {
    const [user, tz] = await Promise.all([getCurrentUser(), getTimeZone()]);
    if (!hasModule(user, "communication")) return <EmptyState icon={Inbox} title="Not available" description="Messages aren't part of your building's services yet." />;
    if (!userCan(user, "community.view")) forbidden();
    const { resident, messages } = await getMyMessages();
    if (!resident) return <EmptyState icon={Inbox} title="For residents" description="This page lists a resident's own messages. Office staff use the Newsletters page." />;
    if (messages.length === 0) return <EmptyState icon={Inbox} title="No messages yet" description="Newsletters and memos will show here." />;

    return (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface shadow-card">
            {messages.map((m) => (
                <li key={m.id}>
                    <Link href={`/messages/${m.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-bg">
                        <span className={cn("size-2 shrink-0 rounded-full", m.read ? "bg-transparent" : "bg-primary-600")} />
                        <span className="min-w-0 flex-1">
                            <span dir="auto" className={cn("block truncate text-ink", !m.read && "font-bold")}>
                                {m.title}
                            </span>
                            <span className="flex items-center gap-2 text-caption text-ink-3">
                                <Tx>{formatDateTime(m.sentAt, tz)}</Tx>
                                {m.files > 0 && (
                                    <span className="flex items-center gap-1">
                                        <Paperclip className="size-3" /> {m.files}
                                    </span>
                                )}
                                {!m.read && <span className="sr-only"><Tx>Not read yet</Tx></span>}
                            </span>
                        </span>
                        <Badge>{NEWSLETTER_KIND_LABEL[m.kind]}</Badge>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
