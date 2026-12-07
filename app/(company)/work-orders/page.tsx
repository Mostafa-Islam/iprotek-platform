/**
 * File: app/(company)/work-orders/page.tsx
 * URL: /work-orders  (optional ?assignee=<staff id> from the Staff page, ?vendor=<vendor id> from the Vendors page)
 * Purpose: Work Orders (Maintenance module) — header with "Add Work Order", 4 stat cards and the
 *          work-order table (status chips, filters, "My work orders"). The API returns only the
 *          work orders inside the user's data scope (technician = assigned to them).
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import AddWorkOrderButton from "@/features/maintenance/work-orders/components/add-work-order-button";
import WorkOrderStats from "@/features/maintenance/work-orders/components/work-order-stats";
import WorkOrdersTable from "@/features/maintenance/work-orders/components/work-orders-table";
import { getWorkOrderFormOptions, getWorkOrders } from "@/features/maintenance/work-orders/data";

// Page shell: data and searchParams are read inside <Suspense> (Cache Components)
export default function WorkOrdersPage({ searchParams }: PageProps<"/work-orders">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading work orders…</p>}>
            <WorkOrdersContent searchParams={searchParams} />
        </Suspense>
    );
}

async function WorkOrdersContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const { assignee, vendor } = await searchParams;
    const user = await getCurrentUser();
    const can = {
        create: userCan(user, "work-orders.create"),
        edit: userCan(user, "work-orders.edit"),
        delete: userCan(user, "work-orders.delete"),
        approve: userCan(user, "work-orders.approve"),
    };

    // Form lists only when the user can add or edit (scoped by the API, so a technician gets them too)
    const [workOrders, options] = await Promise.all([getWorkOrders(), can.create || can.edit ? getWorkOrderFormOptions() : undefined]);

    return (
        <>
            <PageHeader
                title="Work Orders"
                description={user?.role?.scope === "own" ? "Work orders assigned to you" : "Jobs for your staff — what, where, who and by when"}
                actions={can.create && options && <AddWorkOrderButton options={options} />}
            />

            <WorkOrderStats data={workOrders} tz={await getTimeZone()} />

            <WorkOrdersTable
                data={workOrders}
                can={can}
                options={options}
                myStaffId={user?.staffId}
                initialAssignee={typeof assignee === "string" ? assignee : ""}
                initialVendor={typeof vendor === "string" ? vendor : ""}
            />
        </>
    );
}
