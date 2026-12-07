/**
 * File: app/(company)/work-requests/page.tsx
 * URL: /work-requests
 * Purpose: Work Requests (Maintenance module). Reviewers: all requests in their scope, with stat cards,
 *          status chips, filters and search. Requesters (residents, staff): "My Requests" — only their own
 *          (the API's data scope) — and "New Request".
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import AddWorkRequestButton from "@/features/maintenance/work-requests/components/add-work-request-button";
import WorkRequestStats from "@/features/maintenance/work-requests/components/work-request-stats";
import WorkRequestsTable from "@/features/maintenance/work-requests/components/work-requests-table";
import { getWorkRequestFormOptions, getWorkRequests } from "@/features/maintenance/work-requests/data";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function WorkRequestsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading requests…</p>}>
            <WorkRequestsContent />
        </Suspense>
    );
}

async function WorkRequestsContent() {
    const user = await getCurrentUser();
    const canCreate = userCan(user, "work-requests.create");
    // "own" scope = a requester: only their own requests, no requester column
    const requesterView = user?.role?.scope === "own";

    const [requests, options, tz] = await Promise.all([getWorkRequests(), canCreate ? getWorkRequestFormOptions() : undefined, getTimeZone()]);

    return (
        <>
            <PageHeader
                title={requesterView ? "My Requests" : "Work Requests"}
                description={requesterView ? "Report a problem and follow what happens to it" : "Problems reported by residents and staff — review, approve, reject or convert them"}
                actions={options && <AddWorkRequestButton options={options} />}
            />

            <WorkRequestStats data={requests} tz={tz} />

            <WorkRequestsTable data={requests} showRequester={!requesterView} />
        </>
    );
}
