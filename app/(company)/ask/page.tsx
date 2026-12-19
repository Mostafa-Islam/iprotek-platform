/**
 * File: app/(company)/ask/page.tsx
 * URL: /ask
 * Purpose: "Ask": the residents' chat with the assistant (my-assistant.view, Step 44).
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { Bot } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import ChatPanel from "@/features/assistant/components/chat-panel";
import { getChatState } from "@/features/assistant/data";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getT } from "@/i18n/server";
import { hasModule } from "@/lib/permissions";

export default function AskPage() {
    return (
        <Suspense fallback={<div className="mx-auto h-96 w-full max-w-3xl animate-pulse rounded-card bg-border" />}>
            <Content />
        </Suspense>
    );
}

async function Content() {
    const user = await getCurrentUser();
    const { t } = await getT();
    if (!hasModule(user, "assistant")) return <EmptyState icon={Bot} title={t("common.notAvailable")} description={t("common.notAvailableText")} />;
    if (!userCan(user, "my-assistant.view")) forbidden();
    const state = await getChatState();
    if (!state.resident) return <EmptyState icon={Bot} title={t("common.forResidents")} description={t("common.forResidentsText")} />;
    if (!state.enabled) return <EmptyState icon={Bot} title={t("common.notAvailable")} description={t("chat.off")} />;
    return <ChatPanel state={state} />;
}
