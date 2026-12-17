/**
 * File: app/(company)/services/page.tsx
 * URL: /services
 * Purpose: The service catalogue for the office (Resident Services module, services.view, Step 43): what residents can order, with add /
 *          edit / image / deactivate / delete by permission.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { ConciergeBell } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import ServiceCards from "@/features/services/components/service-cards";
import { getServiceFormOptions, getServices } from "@/features/services/data";
import { hasModule } from "@/lib/permissions";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function ServicesPage() {
    return (
        <>
            <PageHeader title="Services" description="What residents can order from their portal: cleaning, car wash and more" />
            <Suspense fallback={<p className="text-ink-3">Loading services…</p>}>
                <ServicesContent />
            </Suspense>
        </>
    );
}

async function ServicesContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "services")) return <EmptyState icon={ConciergeBell} title="Module not enabled" description="Resident Services isn't part of your company's subscription." />;
    if (!userCan(user, "services.view")) forbidden();
    const [services, options] = await Promise.all([getServices(), getServiceFormOptions()]);
    return <ServiceCards services={services} options={options} can={{ create: userCan(user, "services.create"), edit: userCan(user, "services.edit"), delete: userCan(user, "services.delete") }} />;
}
