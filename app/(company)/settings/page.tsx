/**
 * File: app/(company)/settings/page.tsx
 * URL: /settings
 * Purpose: Settings overview (core) — one card per settings page the user may open:
 *          General, Categories, Work Orders, Defects (DLP, Step 36) and Stores (Maintenance module), Leasing (Leasing &
 *          Contracts module, Step 38), Resident Services and Ratings (Step 43), Email and Email Log (Step 41), Import, plus Roles & Permissions.
 *          Stores use the spare-parts permissions (spare-parts.view), not settings.*. Import shows with ANY create
 *          permission of an importable entity (units, residents, staff + assets, vendors, parts with the module).
 */
import { Suspense } from "react";
import { Bot, Bug, ConciergeBell, FileSpreadsheet, KeyRound, Mail, MailCheck, MessageCircle, Settings2, ShieldCheck, Smartphone, Star, Tags, Warehouse, Wrench } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { IMPORT_ENTITY_INFO } from "@/features/import/entities";
import SettingsCard from "@/features/settings/components/settings-card";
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
    const maintenance = hasModule(user, "maintenance");
    // Import: at least one entity the user can create (and whose module the company has)
    const canImport = Object.values(IMPORT_ENTITY_INFO).some((e) => hasModule(user, e.module) && userCan(user, e.permission));

    const cards = [
        { href: "/settings/general", icon: Settings2, title: "General", description: "Display name, time zone, currency, date format and week start", show: userCan(user, "settings.view") },
        {
            href: "/settings/categories",
            icon: Tags,
            title: "Categories",
            description: "Asset, part, work-order, preventive maintenance and defect categories",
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
            href: "/settings/defects",
            icon: Bug,
            title: "Defects (DLP)",
            description: "Fix-by days per severity, default DLP length, joint inspection before \"rectified\"",
            show: maintenance && userCan(user, "settings.view"),
        },
        {
            href: "/settings/leasing",
            icon: KeyRound,
            title: "Leasing",
            description: "Who approves offers, four-eyes, registration before activation, default term / notice / deposit, rent grace days, deposit refunds",
            show: hasModule(user, "leasing") && userCan(user, "settings.view"),
        },
        {
            href: "/settings/services",
            icon: ConciergeBell,
            title: "Resident Services",
            description: "Checklist of the move-in / move-out forms, the signed form by email, block for overdue rent",
            show: hasModule(user, "services") && userCan(user, "settings.view"),
        },
        { href: "/settings/assistant", icon: Bot, title: "AI Assistant", description: "On / off, model, daily limit, tone and the API key", show: hasModule(user, "assistant") && userCan(user, "settings.view") },
        { href: "/settings/whatsapp", icon: MessageCircle, title: "WhatsApp", description: "Number, keys, webhook address and message templates", show: hasModule(user, "whatsapp") && userCan(user, "settings.view") },
        { href: "/settings/resident-app", icon: Smartphone, title: "Resident App", description: "Colour and icon of the app residents install, and their notifications", show: userCan(user, "settings.view") },
        { href: "/settings/ratings", icon: Star, title: "Ratings", description: "Who gets an email when a resident gives 1 or 2 stars", show: userCan(user, "settings.view") },
        { href: "/settings/email", icon: Mail, title: "Email", description: "Sender name, reply-to, and which emails are sent by themselves", show: userCan(user, "settings.view") },
        { href: "/settings/email-log", icon: MailCheck, title: "Email Log", description: "Emails sent to owners and tenants, and sending one again", show: userCan(user, "email-log.view") },
        {
            href: "/settings/stores",
            icon: Warehouse,
            title: "Stores",
            description: "Store rooms, workshops and vans where spare parts are kept",
            show: maintenance && userCan(user, "spare-parts.view"),
        },
        {
            href: "/settings/import",
            icon: FileSpreadsheet,
            title: "Import",
            description: "Load units, residents, staff, assets, vendors and spare parts from Excel templates",
            show: canImport,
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
