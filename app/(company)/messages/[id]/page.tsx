/**
 * File: app/(company)/messages/[id]/page.tsx
 * URL: /messages/<newsletter id>
 * Purpose: One message for a resident (community.view, Step 42): the text and its attachments. Opening it marks it as read. Only
 *          messages sent to them (the stored recipient list), else the 404 page.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { Inbox, Paperclip } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import { MarkMessageRead } from "@/features/communication/components/my-announcement-card";
import { FileList } from "@/features/communication/components/newsletter-files";
import RichText from "@/features/communication/components/rich-text";
import { getMyMessage } from "@/features/communication/data";
import { NEWSLETTER_KIND_LABEL } from "@/features/communication/types";
import { formatDateTime } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { Tx } from "@/i18n/tx";

// Page shell: the URL is read inside <Suspense> (Cache Components)
export default function MessagePage({ params }: PageProps<"/messages/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading message…</Tx></p>}>
            <MessageContent params={params} />
        </Suspense>
    );
}

async function MessageContent({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [user, tz] = await Promise.all([getCurrentUser(), getTimeZone()]);
    if (!hasModule(user, "communication")) return <EmptyState icon={Inbox} title="Not available" description="Messages aren't part of your building's services yet." />;
    if (!userCan(user, "community.view")) forbidden();
    const m = await getMyMessage(id);
    if (!m) notFound();

    return (
        <>
            {!m.read && <MarkMessageRead id={m.id} />}
            <DetailHeader backHref="/messages" title={m.title} subtitle={formatDateTime(m.sentAt, tz)} badges={<Badge>{NEWSLETTER_KIND_LABEL[m.kind]}</Badge>} actions={<></>} />
            <article className="max-w-3xl space-y-6 rounded-card border border-border bg-surface p-6 shadow-card">
                <RichText text={m.body} />
                {m.files.length > 0 && (
                    <section>
                        <h2 className="mb-2 flex items-center gap-2 font-semibold text-ink">
                            <Paperclip className="size-4" /> <Tx>Attachments</Tx>
                        </h2>
                        <FileList files={m.files} urlBase={{ kind: "resident", id: m.id }} />
                    </section>
                )}
            </article>
        </>
    );
}
