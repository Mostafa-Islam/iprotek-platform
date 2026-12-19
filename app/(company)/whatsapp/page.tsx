/**
 * File: app/(company)/whatsapp/page.tsx
 * URL: /whatsapp  (?tab=inbox | log)
 * Purpose: WhatsApp for the office (WhatsApp module, whatsapp.view, Step 44): the inbox and the message log.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { MessageCircle, Settings } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import Tabs from "@/components/ui/tabs";
import { getCurrentUser, userCan } from "@/features/auth/data";
import InboxTable from "@/features/whatsapp/components/inbox-table";
import LogTable from "@/features/whatsapp/components/log-table";
import { getContacts, getMessageLog } from "@/features/whatsapp/data";
import { hasModule } from "@/lib/permissions";

export default function WhatsAppPage({ searchParams }: PageProps<"/whatsapp">) {
    return (
        <>
            <PageHeader
                title="WhatsApp"
                description="Problems and questions residents and staff sent on WhatsApp"
                actions={
                    <Link href="/settings/whatsapp" className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        <Settings className="size-4" /> Settings
                    </Link>
                }
            />
            <Suspense fallback={<p className="text-ink-3">Loading messages…</p>}>
                <Content searchParams={searchParams} />
            </Suspense>
        </>
    );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "whatsapp")) return <EmptyState icon={MessageCircle} title="Module not enabled" description="WhatsApp isn't part of your company's subscription." />;
    if (!userCan(user, "whatsapp.view")) forbidden();
    const [{ tab }, contacts, log] = await Promise.all([searchParams, getContacts(), getMessageLog()]);
    return (
        <Tabs
            defaultId={typeof tab === "string" ? tab : undefined}
            items={[
                { id: "inbox", label: "Inbox", count: contacts.filter((c) => c.needsReply).length, content: <InboxTable data={contacts} /> },
                { id: "log", label: "Message Log", content: <LogTable data={log} /> },
            ]}
        />
    );
}
