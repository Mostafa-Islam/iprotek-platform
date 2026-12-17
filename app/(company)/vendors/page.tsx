/**
 * File: app/(company)/vendors/page.tsx
 * URL: /vendors
 * Purpose: Vendors (Maintenance module) — external contractors and parts suppliers.
 *          Header with "Import" (Excel wizard) + "Add Vendor" (vendors.create) + table with filters (service, status, search)
 *          and ⋯ Edit / Work orders / Activate / Deactivate / Delete.
 */
import { Suspense } from "react";
import { Truck } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import ImportLink from "@/features/import/components/import-link";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AddVendorButton from "@/features/maintenance/vendors/components/add-vendor-button";
import VendorsTable from "@/features/maintenance/vendors/components/vendors-table";
import { getVendors, getVendorServices } from "@/features/maintenance/vendors/data";
import { getAverages } from "@/features/ratings/data";
import { hasModule } from "@/lib/permissions";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function VendorsPage() {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading vendors…</p>}>
            <VendorsContent />
        </Suspense>
    );
}

async function VendorsContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "maintenance")) {
        return <EmptyState icon={Truck} title="Module not enabled" description="Vendors come with the Asset & Maintenance module." />;
    }
    const can = { create: userCan(user, "vendors.create"), edit: userCan(user, "vendors.edit"), delete: userCan(user, "vendors.delete") };
    const [vendors, services, ratings] = await Promise.all([getVendors(), getVendorServices(), userCan(user, "ratings.view") ? getAverages("vendor") : undefined]);

    return (
        <>
            <PageHeader
                title="Vendors"
                description="External contractors who take work orders, and suppliers you receive parts from"
                actions={
                    can.create && (
                        <div className="flex flex-wrap items-center gap-2">
                            <ImportLink entity="vendors" />
                            <AddVendorButton services={services} />
                        </div>
                    )
                }
            />
            <VendorsTable data={vendors} services={services} can={can} showWorkOrders={userCan(user, "work-orders.view")} ratings={ratings} />
        </>
    );
}
