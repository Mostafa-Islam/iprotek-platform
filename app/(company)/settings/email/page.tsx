/**
 * File: app/(company)/settings/email/page.tsx
 * URL: /settings/email
 * Purpose: Settings → Email (Step 41): sender name and reply-to (core), and which emails the Leasing module sends by itself
 *          (monthly owner report, overdue rent notices) and for the Communication module (Step 42). Read-only until "Edit" (needs "settings.edit").
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import CommunicationEmailsForm from "@/features/settings/components/communication-emails-form";
import EmailSettingsForm from "@/features/settings/components/email-settings-form";
import LeasingEmailsForm from "@/features/settings/components/leasing-emails-form";
import { getSetting } from "@/features/settings/data";
import { hasModule } from "@/lib/permissions";

export default function EmailSettingsPage() {
    return (
        <>
            <PageHeader title="Email Settings" description="How your emails look, and which ones are sent by themselves" />

            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <EmailSettings />
            </Suspense>
        </>
    );
}

async function EmailSettings() {
    const user = await getCurrentUser();
    const leasing = hasModule(user, "leasing"); // the API answers 403 for a module's key without the module
    const communication = hasModule(user, "communication");
    const [email, leasingEmails, communicationEmails] = await Promise.all([
        getSetting("email"),
        leasing ? getSetting("leasing-emails") : undefined,
        communication ? getSetting("communication-emails") : undefined,
    ]);
    if (!email) notFound();
    const canEdit = userCan(user, "settings.edit");

    return (
        <div className="max-w-3xl space-y-6">
            <EmailSettingsForm initial={email} companyName={user?.company?.name ?? ""} canEdit={canEdit} />
            {leasingEmails && <LeasingEmailsForm initial={leasingEmails} canEdit={canEdit} />}
            {communicationEmails && <CommunicationEmailsForm initial={communicationEmails} canEdit={canEdit} />}
        </div>
    );
}
