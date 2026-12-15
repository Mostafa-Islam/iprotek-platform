/**
 * File: app/(company)/settings/leasing/page.tsx
 * URL: /settings/leasing
 * Purpose: Settings → Leasing (Leasing & Contracts module, Step 38) — offer approval mode, four-eyes, registration required
 *          to activate, and the defaults of new offers / contracts — and rent (Step 39, key "rent"): grace days, bounced cheque
 *          charge, four-eyes on deposit refunds; agents' commission and the facility block for overdue rent (Step 40). Read-only until "Edit" (needs "settings.edit").
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import LeasingSettingsForm from "@/features/settings/components/leasing-settings-form";
import RentSettingsForm from "@/features/settings/components/rent-settings-form";
import { getSetting } from "@/features/settings/data";
import { hasModule } from "@/lib/permissions";

export default function LeasingSettingsPage() {
    return (
        <>
            <PageHeader title="Leasing Settings" description="Who approves offers, the defaults of new offers and contracts, and the rent rules" />

            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <LeasingSettings />
            </Suspense>
        </>
    );
}

async function LeasingSettings() {
    // Module page: only when the company has Leasing & Contracts
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) {
        return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing settings come with the Leasing & Contracts module." />;
    }

    const [setting, rent] = await Promise.all([getSetting("leasing"), getSetting("rent")]);
    if (!setting || !rent) notFound();
    const canEdit = userCan(user, "settings.edit");

    return (
        <>
            <LeasingSettingsForm initial={setting} canEdit={canEdit} />
            <RentSettingsForm initial={rent} canEdit={canEdit} />
        </>
    );
}
