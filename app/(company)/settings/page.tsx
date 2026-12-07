/**
 * File: app/(company)/settings/page.tsx
 * URL: /settings
 * Purpose: Settings overview (core) — one card per settings page the user may open:
 *          General, Categories, Work Orders and Stores (Maintenance module), plus Roles & Permissions (under People).
 *          Stores use the spare-parts permissions (spare-parts.view), not settings.*.
 */
import { Suspense } from "react";
import { Settings2, ShieldCheck, Tags, Warehouse, Wrench } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import SettingsCard from "@/features/settings/components/settings-card";
import { mockSession } from "@/lib/mock-session";
import { hasModule } from "@/lib/permissions";

export default function SettingsPage() {
    return (
        <>
            <PageHeader title="Settings" description="Configure the platform for your company" />

            {/* Cards depend on the user's permissions → inside Suspense */}
            <Suspense fallback={<p className="text-ink-3">Loading settings…</p>}>
                <SettingsCards />
            </Suspense>
        </>
    );
}

// Only the cards this user (and the company plan) allows
async function SettingsCards() {
    const user = await getCurrentUser();
    const maintenance = hasModule(mockSession, "maintenance");

    const cards = [
        { href: "/settings/general", icon: Settings2, title: "General", description: "Display name, time zone, currency, date format and week start", show: userCan(user, "settings.view") },
        {
            href: "/settings/categories",
            icon: Tags,
            title: "Categories",
            description: "Asset, part, work-order and preventive maintenance categories",
            show: maintenance && userCan(user, "categories.view"),
        },
        {
            href: "/settings/work-orders",
            icon: Wrench,
            title: "Work Orders",
            description: "Required fields, automation and notifications for work orders",
            show: maintenance && userCan(user, "settings.view"),
        },
        {
            href: "/settings/stores",
            icon: Warehouse,
            title: "Stores",
            description: "Store rooms, workshops and vans where spare parts are kept",
            show: maintenance && userCan(user, "spare-parts.view"),
        },
        { href: "/roles", icon: ShieldCheck, title: "Roles & Permissions", description: "Who can see and do what (managed under People)", show: userCan(user, "roles.view") },
    ].filter((c) => c.show);

    if (cards.length === 0) return <EmptyState icon={Settings2} title="No settings available" description="Your role doesn't include any settings pages." />;

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {cards.map((c) => (
                <SettingsCard key={c.href} href={c.href} icon={c.icon} title={c.title} description={c.description} />
            ))}
        </div>
    );
}
