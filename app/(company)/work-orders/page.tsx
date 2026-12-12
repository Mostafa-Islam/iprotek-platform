/**
 * File: app/(company)/work-orders/page.tsx
 * URL: /work-orders  (optional ?assignee=<staff id> from the Staff page, ?vendor=<vendor id> from the Vendors page;
 *      from the dashboard: ?status=OPEN,IN_PROGRESS · ?overdue=1 · ?due=today · ?completed=month · ?checklist=open ·
 *      ?source=ppm — filtered by the API (company time zone), unknown values ignored; from a building / unit page:
 *      ?buildingId= · ?unitId=)
 * Purpose: Work Orders (Maintenance module) — header with "Add Work Order", 4 stat cards and the
 *          work-order table (status chips, filters, "My work orders"). The API returns only the
 *          work orders inside the user's data scope (technician = assigned to them).
 *          "?new=1" (dashboard quick action) opens the Add form at once (only when the user may add).
 */
import { Suspense } from "react";
import { z } from "zod";
import UrlFilterNote from "@/components/ui/url-filter-note";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import AddWorkOrderButton from "@/features/maintenance/work-orders/components/add-work-order-button";
import WorkOrderStats from "@/features/maintenance/work-orders/components/work-order-stats";
import WorkOrdersTable from "@/features/maintenance/work-orders/components/work-orders-table";
import { getWorkOrderFormOptions, getWorkOrders, type WorkOrderListFilter } from "@/features/maintenance/work-orders/data";
import { WO_STATUS_LABEL } from "@/features/maintenance/work-orders/tones";
import { WO_STATUSES } from "@/features/maintenance/work-orders/types";
import { pickFlag, pickList, pickOne } from "@/lib/url-filters";

// Page shell: data and searchParams are read inside <Suspense> (Cache Components)
export default function WorkOrdersPage({ searchParams }: PageProps<"/work-orders">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading work orders…</p>}>
            <WorkOrdersContent searchParams={searchParams} />
        </Suspense>
    );
}

async function WorkOrdersContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const params = await searchParams;
    const { assignee, vendor } = params;

    // Dashboard links: filters the API applies (each value checked; unknown ones ignored)
    const filter: WorkOrderListFilter = {
        status: pickList(params.status, z.enum(WO_STATUSES)),
        overdue: pickFlag(params.overdue),
        due: pickOne(params.due, z.literal("today")),
        completed: pickOne(params.completed, z.literal("month")),
        checklist: pickOne(params.checklist, z.literal("open")),
        source: pickOne(params.source, z.enum(["ppm", "manual"])),
        buildingId: pickOne(params.buildingId, z.uuid()),
        unitId: pickOne(params.unitId, z.uuid()),
    };
    const labels = [
        filter.status && filter.status.map((s) => WO_STATUS_LABEL[s]).join(", "),
        filter.overdue && "Overdue",
        filter.due && "Due today",
        filter.completed && "Completed this month",
        filter.checklist && "Checklist to do",
        filter.source && (filter.source === "ppm" ? "From PPM plans" : "Manual"),
    ].filter((l): l is string => !!l);
    const user = await getCurrentUser();
    const can = {
        create: userCan(user, "work-orders.create"),
        edit: userCan(user, "work-orders.edit"),
        delete: userCan(user, "work-orders.delete"),
        approve: userCan(user, "work-orders.approve"),
    };

    // Form lists only when the user can add or edit (scoped by the API, so a technician gets them too)
    const [workOrders, options] = await Promise.all([getWorkOrders(filter), can.create || can.edit ? getWorkOrderFormOptions() : undefined]);

    // Place filters (building / unit page "View all"): named from the rows when there are some
    if (filter.buildingId) labels.push(`Building: ${workOrders[0]?.buildingName ?? "selected building"}`);
    if (filter.unitId) labels.push(`Unit: ${workOrders[0]?.unitNumber ?? "selected unit"}`);

    return (
        <>
            <PageHeader
                title="Work Orders"
                description={user?.role?.scope === "own" ? "Work orders assigned to you" : "Jobs for your staff — what, where, who and by when"}
                actions={can.create && options && <AddWorkOrderButton options={options} defaultOpen={pickFlag(params.new)} />}
            />

            <UrlFilterNote labels={labels} clearHref="/work-orders" />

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
