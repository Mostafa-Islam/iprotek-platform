/**
 * File: app/(company)/assistant/page.tsx
 * URL: /assistant  (?tab=knowledge | usage | conversations, &from=&to= for the usage)
 * Purpose: The AI assistant for the office (Assistant module, Step 44): knowledge base and usage (assistant.view), conversations
 *          (assistant-transcripts.view). On / off, model, key and tone: Settings → Assistant.
 */
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { forbidden } from "next/navigation";
import { Bot, Settings } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import Tabs from "@/components/ui/tabs";
import KnowledgePanel from "@/features/assistant/components/knowledge-panel";
import TranscriptsTable from "@/features/assistant/components/transcripts-table";
import { getAssistantUsage, getKnowledge, getTranscripts } from "@/features/assistant/data";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import ReportFiltersBar from "@/features/reports/components/report-filters";
import ReportView from "@/features/reports/components/report-view";
import { todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

export default function AssistantPage({ searchParams }: PageProps<"/assistant">) {
    return (
        <>
            <PageHeader
                title="AI Assistant"
                description="What it may answer from, how much it is used, and what residents asked"
                actions={
                    <Link href="/settings/assistant" className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        <Settings className="size-4" /> Settings
                    </Link>
                }
            />
            <Suspense fallback={<p className="text-ink-3">Loading assistant…</p>}>
                <Content searchParams={searchParams} />
            </Suspense>
        </>
    );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "assistant")) return <EmptyState icon={Bot} title="Module not enabled" description="AI Assistant isn't part of your company's subscription." />;
    const canView = userCan(user, "assistant.view");
    const canRead = userCan(user, "assistant-transcripts.view");
    if (!canView && !canRead) forbidden();
    const params = await searchParams;
    await connection(); // "today" below is this request's
    const text = (k: string) => (typeof params[k] === "string" && params[k] ? (params[k] as string) : undefined);
    const today = todayKey(await getTimeZone());
    const from = text("from") ?? `${today.slice(0, 8)}01`;
    const to = text("to") ?? today;
    const [knowledge, usage, transcripts] = await Promise.all([canView ? getKnowledge() : [], canView ? getAssistantUsage(from, to) : undefined, canRead ? getTranscripts() : []]);

    return (
        <Tabs
            defaultId={text("tab") ?? (text("from") ? "usage" : undefined)}
            items={[
                ...(canView
                    ? [
                          { id: "knowledge", label: "Knowledge", count: knowledge.length, content: <KnowledgePanel entries={knowledge} canEdit={userCan(user, "assistant.edit")} /> },
                          {
                              id: "usage",
                              label: "Usage",
                              content: (
                                  <>
                                      <ReportFiltersBar filters={{ from, to }} dateHint="Messages in" selects={[]} today={today} />
                                      {usage ? <ReportView report={usage} /> : <p className="text-small text-ink-3">Choose a period of at most 366 days.</p>}
                                  </>
                              ),
                          },
                      ]
                    : []),
                ...(canRead ? [{ id: "conversations", label: "Conversations", count: transcripts.length, content: <TranscriptsTable data={transcripts} /> }] : []),
            ]}
        />
    );
}
