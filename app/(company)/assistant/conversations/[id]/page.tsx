/**
 * File: app/(company)/assistant/conversations/[id]/page.tsx
 * URL: /assistant/conversations/<id>
 * Purpose: One conversation of a resident with the assistant (assistant-transcripts.view, Step 44). Opening this page writes an audit row.
 */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bot } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import { getTranscript } from "@/features/assistant/data";
import { cn } from "@/lib/utils";

export default function TranscriptPage({ params }: PageProps<"/assistant/conversations/[id]">) {
    return (
        <>
            <Link href="/assistant?tab=conversations" className="mb-4 inline-flex items-center gap-2 text-small font-medium text-primary-600 hover:underline">
                <ArrowLeft className="size-4 rtl:rotate-180" /> Conversations
            </Link>
            <Suspense fallback={<p className="text-ink-3">Loading conversation…</p>}>
                <Content params={params} />
            </Suspense>
        </>
    );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const c = await getTranscript(id);
    if (!c) notFound();
    return (
        <SectionCard icon={Bot} title={c.residentName} description={c.channel === "WHATSAPP" ? "On WhatsApp" : "In the app"} className="mx-auto max-w-3xl">
            {c.workRequestId && (
                <p className="mb-4 text-small text-ink-2">
                    Passed to the office:{" "}
                    <Link href={`/work-requests/${c.workRequestId}`} className="font-medium text-primary-600 hover:underline">
                        {c.workRequestCode}
                    </Link>
                </p>
            )}
            <ul className="space-y-3">
                {c.messages.map((m) => (
                    <li key={m.id} className={cn("w-fit max-w-[85%]", m.role === "RESIDENT" && "ms-auto")}>
                        <p dir="auto" className={cn("rounded-card px-4 py-2.5 break-words whitespace-pre-wrap", m.role === "RESIDENT" ? "bg-primary-600 text-white" : m.role === "SYSTEM" ? "bg-success-soft text-success-ink" : "bg-bg text-ink")}>
                            {m.text}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-caption text-ink-3">
                            <FormattedDate value={m.createdAt} time />
                            {m.toolsUsed.map((t) => (
                                <Badge key={t}>{t.replace(/_/g, " ")}</Badge>
                            ))}
                            {m.failed && <Badge tone="danger">No answer</Badge>}
                        </p>
                    </li>
                ))}
            </ul>
        </SectionCard>
    );
}
