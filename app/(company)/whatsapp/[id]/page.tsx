/**
 * File: app/(company)/whatsapp/[id]/page.tsx
 * URL: /whatsapp/<contact id>
 * Purpose: One WhatsApp conversation (whatsapp.view, Step 44). Opening this page writes an audit row.
 */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser, userCan } from "@/features/auth/data";
import ConversationView from "@/features/whatsapp/components/conversation-view";
import { getConversation } from "@/features/whatsapp/data";

export default function WhatsAppConversationPage({ params }: PageProps<"/whatsapp/[id]">) {
    return (
        <>
            <Link href="/whatsapp" className="mb-4 inline-flex items-center gap-2 text-small font-medium text-primary-600 hover:underline">
                <ArrowLeft className="size-4 rtl:rotate-180" /> Inbox
            </Link>
            <Suspense fallback={<p className="text-ink-3">Loading conversation…</p>}>
                <Content params={params} />
            </Suspense>
        </>
    );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const contact = await getConversation(id);
    if (!contact) notFound();
    return <ConversationView contact={contact} canEdit={userCan(await getCurrentUser(), "whatsapp.edit")} />;
}
