/**
 * File: app/(company)/announcements/page.tsx
 * URL: /announcements  (?new=1 = open "New Announcement" — dashboard quick action)
 * Purpose: Announcements for the office (Communication module, announcements.view, Step 42): drafts, scheduled, published, expired and
 *          archived ones in the user's scope, with how many residents read them. Residents see theirs on /dashboard.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { Megaphone } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AnnouncementsTable, { AddAnnouncementButton } from "@/features/communication/components/announcements-table";
import { getAnnouncements, getCommunicationOptions } from "@/features/communication/data";
import { hasModule } from "@/lib/permissions";
import { pickFlag } from "@/lib/url-filters";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function AnnouncementsPage({ searchParams }: PageProps<"/announcements">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading announcements…</p>}>
            <AnnouncementsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function AnnouncementsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "communication")) return <EmptyState icon={Megaphone} title="Module not enabled" description="Communication isn't part of your company's subscription." />;
    if (!userCan(user, "announcements.view")) forbidden();

    const can = { create: userCan(user, "announcements.create"), edit: userCan(user, "announcements.edit"), delete: userCan(user, "announcements.delete"), approve: userCan(user, "announcements.approve") };
    const params = await searchParams;
    const [announcements, options] = await Promise.all([getAnnouncements(), can.create || can.edit ? getCommunicationOptions() : undefined]);

    return (
        <>
            <PageHeader title="Announcements" description="News on the residents' home page" actions={can.create && options && <AddAnnouncementButton options={options} defaultOpen={pickFlag(params.new)} />} />
            <AnnouncementsTable data={announcements} options={options} can={can} />
        </>
    );
}
