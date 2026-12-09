/**
 * File: app/(company)/settings/stores/page.tsx
 * URL: /settings/stores
 * Purpose: Settings → Stores (Maintenance module) — where spare parts are kept. Uses the spare-parts
 *          permissions (view: spare-parts.view; add / edit / delete: spare-parts.edit), not settings.*.
 */
import { Suspense } from "react";
import { Warehouse } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import StoresTable from "@/features/maintenance/stores/components/stores-table";
import { getStoreFormOptions, getStores } from "@/features/maintenance/stores/data";
import { hasModule } from "@/lib/permissions";

export default function StoresSettingsPage() {
    return (
        <>
            <PageHeader title="Stores" description="Store rooms, workshops and vans where spare parts are kept" />
            <Suspense fallback={<p className="text-ink-3">Loading stores…</p>}>
                <StoresContent />
            </Suspense>
        </>
    );
}

async function StoresContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "maintenance")) {
        return <EmptyState icon={Warehouse} title="Module not enabled" description="Stores come with the Asset & Maintenance module." />;
    }
    const canEdit = userCan(user, "spare-parts.edit");
    const [stores, options] = await Promise.all([getStores(), canEdit ? getStoreFormOptions() : { buildings: [], levels: [], units: [] }]);
    return <StoresTable data={stores} options={options} canEdit={canEdit} />;
}
