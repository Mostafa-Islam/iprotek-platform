/**
 * File: app/(company)/settings/whatsapp/page.tsx
 * URL: /settings/whatsapp
 * Purpose: Settings → WhatsApp (Step 44): the switch, number and templates (key "whatsapp"), the keys of the Meta app, the webhook address.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import SecretsCard from "@/features/settings/components/secrets-card";
import WhatsAppSettingsForm, { WebhookCard } from "@/features/settings/components/whatsapp-settings-form";
import { getSecrets, getSetting } from "@/features/settings/data";
import { getWebhookPath } from "@/features/whatsapp/data";
import { hasModule } from "@/lib/permissions";

export default function WhatsAppSettingsPage() {
    return (
        <>
            <PageHeader title="WhatsApp Settings" description="Residents report problems and ask questions on WhatsApp" />
            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <Content />
            </Suspense>
        </>
    );
}

async function Content() {
    const user = await getCurrentUser();
    if (!hasModule(user, "whatsapp")) return <EmptyState icon={MessageCircle} title="Module not enabled" description="These settings come with the WhatsApp module." />;
    const [setting, secrets, path] = await Promise.all([getSetting("whatsapp"), getSecrets("whatsapp"), userCan(user, "whatsapp.view") ? getWebhookPath() : null]);
    if (!setting) notFound();
    const canEdit = userCan(user, "settings.edit");
    return (
        <div className="max-w-4xl space-y-6">
            <WhatsAppSettingsForm initial={setting} canEdit={canEdit} />
            <SecretsCard secrets={secrets} canEdit={canEdit} description="From your Meta app. The verify token is a text you choose yourself" />
            {path && <WebhookCard url={`${(process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")}${path}`} />}
        </div>
    );
}
