/**
 * File: app/(company)/classes/page.tsx
 * URL: /classes  (?new=1 opens "Add Class")
 * Purpose: Classes for the office (Privileges module, classes.view, Step 44). Residents book on /my-classes.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { CalendarDays } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import ClassesTable from "@/features/privileges/components/classes-table";
import { getClasses, getPrivilegeOptions } from "@/features/privileges/data";
import { todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

export default function ClassesPage({ searchParams }: PageProps<"/classes">) {
    return (
        <>
            <PageHeader title="Classes" description="Gym, yoga, swimming, kids: seats, waitlists and attendance" />
            <Suspense fallback={<p className="text-ink-3">Loading classes…</p>}>
                <Content searchParams={searchParams} />
            </Suspense>
        </>
    );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "privileges")) return <EmptyState icon={CalendarDays} title="Module not enabled" description="Privileges & Classes isn't part of your company's subscription." />;
    if (!userCan(user, "classes.view")) forbidden();
    const canCreate = userCan(user, "classes.create");
    const [classes, options, tz, params] = await Promise.all([getClasses(), formOptions(userCan(user, "privileges.view")), getTimeZone(), searchParams]);
    return <ClassesTable data={classes} options={options} today={todayKey(tz)} canCreate={canCreate} defaultOpen={params.new === "1"} />;
}

// The lists of the form need privileges.view; without it the class can still be read
async function formOptions(allowed: boolean) {
    return allowed ? getPrivilegeOptions() : { tiers: [], buildings: [], areas: [], residents: [], scopeAll: false };
}
