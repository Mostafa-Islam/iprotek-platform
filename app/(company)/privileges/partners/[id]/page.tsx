/**
 * File: app/(company)/privileges/partners/[id]/page.tsx
 * URL: /privileges/partners/<id>
 * Purpose: One partner (privileges.view, Step 44): details, logo, the page link for its staff, offers, latest uses.
 */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import PartnerView from "@/features/privileges/components/partner-view";
import { getPartner, getPrivilegeOptions } from "@/features/privileges/data";
import { todayKey } from "@/lib/format";

export default function PartnerPage({ params }: PageProps<"/privileges/partners/[id]">) {
    return (
        <>
            <Link href="/privileges?tab=partners" className="mb-4 inline-flex items-center gap-2 text-small font-medium text-primary-600 hover:underline">
                <ArrowLeft className="size-4 rtl:rotate-180" /> Partners
            </Link>
            <Suspense fallback={<p className="text-ink-3">Loading partner…</p>}>
                <Content params={params} />
            </Suspense>
        </>
    );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const partner = await getPartner(id);
    if (!partner) notFound();
    const [user, options, tz] = await Promise.all([getCurrentUser(), getPrivilegeOptions(), getTimeZone()]);
    return <PartnerView partner={partner} tiers={options.tiers} today={todayKey(tz)} can={{ create: userCan(user, "privileges.create"), edit: userCan(user, "privileges.edit"), delete: userCan(user, "privileges.delete") }} />;
}
