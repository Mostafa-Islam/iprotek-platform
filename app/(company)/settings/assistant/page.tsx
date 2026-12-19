/**
 * File: app/(company)/settings/assistant/page.tsx
 * URL: /settings/assistant
 * Purpose: Settings → Assistant (Step 44): the switch, provider, model, limit and tone (key "assistant"), and the API key.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Bot } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AssistantSettingsForm from "@/features/settings/components/assistant-settings-form";
import SecretsCard from "@/features/settings/components/secrets-card";
import { getSecrets, getSetting } from "@/features/settings/data";
import { hasModule } from "@/lib/permissions";

export default function AssistantSettingsPage() {
    return (
        <>
            <PageHeader title="Assistant Settings" description="The AI chat of the resident app" />
            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <Content />
            </Suspense>
        </>
    );
}

async function Content() {
    const user = await getCurrentUser();
    if (!hasModule(user, "assistant")) return <EmptyState icon={Bot} title="Module not enabled" description="These settings come with the AI Assistant module." />;
    const [setting, secrets] = await Promise.all([getSetting("assistant"), getSecrets("assistant")]);
    if (!setting) notFound();
    const canEdit = userCan(user, "settings.edit");
    return (
        <div className="max-w-4xl space-y-6">
            <AssistantSettingsForm initial={setting} canEdit={canEdit} />
            <SecretsCard secrets={secrets} canEdit={canEdit} description="Your own Anthropic account pays for the answers" />
        </div>
    );
}
