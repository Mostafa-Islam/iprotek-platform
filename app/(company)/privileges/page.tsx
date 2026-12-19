/**
 * File: app/(company)/privileges/page.tsx
 * URL: /privileges  (?tab=cards | tiers | partners)
 * Purpose: Privilege cards for the office (Privileges module, privileges.view, Step 44): residents' cards, card tiers, partners.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { Crown } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import Tabs from "@/components/ui/tabs";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import CardsTable from "@/features/privileges/components/cards-table";
import PartnersTable from "@/features/privileges/components/partners-table";
import TiersPanel from "@/features/privileges/components/tiers-panel";
import { getCards, getPartners, getPrivilegeOptions, getTiers } from "@/features/privileges/data";
import { todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function PrivilegesPage({ searchParams }: PageProps<"/privileges">) {
    return (
        <>
            <PageHeader title="Privilege Cards" description="Card tiers for your residents, and the partners that give them offers" />
            <Suspense fallback={<p className="text-ink-3">Loading cards…</p>}>
                <Content searchParams={searchParams} />
            </Suspense>
        </>
    );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "privileges")) return <EmptyState icon={Crown} title="Module not enabled" description="Privileges & Classes isn't part of your company's subscription." />;
    if (!userCan(user, "privileges.view")) forbidden();
    const { tab } = await searchParams;
    const [tiers, cards, partners, options, tz] = await Promise.all([getTiers(), getCards(), getPartners(), getPrivilegeOptions(), getTimeZone()]);
    const today = todayKey(tz);
    const can = { create: userCan(user, "privileges.create"), edit: userCan(user, "privileges.edit"), delete: userCan(user, "privileges.delete") };
    return (
        <Tabs
            defaultId={typeof tab === "string" ? tab : undefined}
            items={[
                { id: "cards", label: "Cards", count: cards.rows.filter((c) => c.state !== "ended").length, content: <CardsTable data={cards.rows} truncated={cards.truncated} options={options} canEdit={can.edit} /> },
                { id: "tiers", label: "Tiers", count: tiers.length, content: <TiersPanel tiers={tiers} options={options} can={can} /> },
                { id: "partners", label: "Partners & Offers", count: partners.length, content: <PartnersTable data={partners} today={today} canCreate={can.create} /> },
            ]}
        />
    );
}
