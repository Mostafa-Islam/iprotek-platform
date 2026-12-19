/**
 * File: app/(company)/my-classes/page.tsx
 * URL: /my-classes
 * Purpose: Classes for residents (my-privileges.view, Step 44): book a seat, join the waitlist, give up a place.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { CalendarDays } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import MyClasses from "@/features/privileges/components/my-classes";
import { getMyClasses } from "@/features/privileges/data";
import { getT } from "@/i18n/server";
import { hasModule } from "@/lib/permissions";

export default function MyClassesPage() {
    return (
        <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-border" />}>
            <Content />
        </Suspense>
    );
}

async function Content() {
    const user = await getCurrentUser();
    const { t } = await getT();
    if (!hasModule(user, "privileges")) return <EmptyState icon={CalendarDays} title={t("common.notAvailable")} description={t("common.notAvailableText")} />;
    if (!userCan(user, "my-privileges.view")) forbidden();
    const { resident, sessions } = await getMyClasses();
    return (
        <>
            <PageHeader title={t("classes.title")} description={t("classes.subtitle")} />
            {resident ? <MyClasses sessions={sessions} /> : <EmptyState icon={CalendarDays} title={t("common.forResidents")} description={t("common.forResidentsText")} />}
        </>
    );
}
