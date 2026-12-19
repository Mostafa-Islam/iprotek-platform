/**
 * File: app/(company)/classes/[id]/page.tsx
 * URL: /classes/<id>
 * Purpose: One class for the office (classes.view, Step 44): facts, dates, seats, clash warnings, attendees and attendance.
 */
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import ClassView from "@/features/privileges/components/class-view";
import { getClass, getPrivilegeOptions } from "@/features/privileges/data";
import { todayKey } from "@/lib/format";

export default function ClassPage({ params }: PageProps<"/classes/[id]">) {
    return (
        <>
            <Link href="/classes" className="mb-4 inline-flex items-center gap-2 text-small font-medium text-primary-600 hover:underline">
                <ArrowLeft className="size-4 rtl:rotate-180" /> Classes
            </Link>
            <Suspense fallback={<p className="text-ink-3">Loading class…</p>}>
                <Content params={params} />
            </Suspense>
        </>
    );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const item = await getClass(id);
    if (!item) notFound();
    await connection(); // the clock below is this request's
    const [user, tz] = await Promise.all([getCurrentUser(), getTimeZone()]);
    const options = userCan(user, "privileges.view") ? await getPrivilegeOptions() : { tiers: [], buildings: [], areas: [], residents: [], scopeAll: false };
    return <ClassView item={item} options={options} today={todayKey(tz)} now={new Date().getTime()} can={{ edit: userCan(user, "classes.edit"), delete: userCan(user, "classes.delete"), export: userCan(user, "classes.export") }} />;
}
