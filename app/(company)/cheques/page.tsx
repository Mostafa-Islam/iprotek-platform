/**
 * File: app/(company)/cheques/page.tsx
 * URL: /cheques  (?view=to-deposit|deposited|bounced|in-hand|to-return — filtered by the API; no view = all; unknown ignored)
 * Purpose: Cheque Register (Leasing & Contracts module, rent.view, Step 39, requirement #12): post-dated cheques of every lease
 *          in the user's scope. To deposit = cheque date within 7 days or passed; bounced = the rent is still to pay; return to
 *          tenant = not needed any more. Actions in the "⋯" menu (rent.edit); cheques are received on the lease.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import ChequesTable from "@/features/leasing/rent/components/cheques-table";
import ViewLinks from "@/features/leasing/rent/components/view-links";
import { getCheques } from "@/features/leasing/rent/data";
import { CHEQUE_VIEW_LABEL } from "@/features/leasing/rent/tones";
import { CHEQUE_VIEWS } from "@/features/leasing/rent/types";
import { todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

export default function ChequesPage({ searchParams }: PageProps<"/cheques">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading cheques…</p>}>
            <ChequesContent searchParams={searchParams} />
        </Suspense>
    );
}

async function ChequesContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "rent.view")) forbidden();

    const view = pickOne((await searchParams).view, z.enum(CHEQUE_VIEWS));
    const [cheques, tz] = await Promise.all([getCheques({ view }), getTimeZone()]);

    return (
        <>
            <PageHeader title="Cheque Register" description="Post-dated rent cheques: in hand, at the bank, cleared, bounced" />
            <ViewLinks
                label="Cheque view"
                links={[...CHEQUE_VIEWS.map((v) => ({ href: `/cheques?view=${v}`, label: CHEQUE_VIEW_LABEL[v], active: v === view, warn: v === "bounced" })), { href: "/cheques", label: "All", active: !view }]}
            />
            {/* The bank charge field starts empty here: the API uses the "rent" setting when it is left out */}
            <ChequesTable data={cheques} today={todayKey(tz)} canEdit={userCan(user, "rent.edit")} canOpenLease={userCan(user, "leasing.view")} />
        </>
    );
}
