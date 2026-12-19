/**
 * File: app/(company)/my-card/page.tsx
 * URL: /my-card
 * Purpose: A resident's privilege card and the offers it can use (my-privileges.view, Step 44). The QR is made new on every visit.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { CreditCard } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import { getCurrentUser, userCan } from "@/features/auth/data";
import MyOffers from "@/features/privileges/components/my-offers";
import PrivilegeCard from "@/features/privileges/components/privilege-card";
import { getMyCard, getMyOffers } from "@/features/privileges/data";
import { getT } from "@/i18n/server";
import { hasModule } from "@/lib/permissions";

export default function MyCardPage() {
    return (
        <Suspense fallback={<div className="mx-auto h-96 w-full max-w-md animate-pulse rounded-hero bg-border" />}>
            <Content />
        </Suspense>
    );
}

async function Content() {
    const user = await getCurrentUser();
    const { t } = await getT();
    if (!hasModule(user, "privileges")) return <EmptyState icon={CreditCard} title={t("common.notAvailable")} description={t("common.notAvailableText")} />;
    if (!userCan(user, "my-privileges.view")) forbidden();
    const { resident, card } = await getMyCard();
    if (!resident) return <EmptyState icon={CreditCard} title={t("common.forResidents")} description={t("common.forResidentsText")} />;
    if (!card) return <EmptyState icon={CreditCard} title={t("card.none")} description={t("card.noneText")} />;
    return (
        <div className="space-y-8">
            <h1 className="text-h1 font-bold text-primary-600">{t("card.title")}</h1>
            <PrivilegeCard card={card} />
            <section className="space-y-4">
                <h2 className="text-h2 font-semibold text-ink">{t("card.offers")}</h2>
                <MyOffers offers={await getMyOffers()} />
            </section>
        </div>
    );
}
