/**
 * File: app/(company)/more/page.tsx
 * URL: /more
 * Purpose: "More" tab of the resident app (Step 44): visits, events, forms, the assistant, notification settings, language, log out.
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser } from "@/features/auth/data";
import LanguageSwitch from "@/features/resident-app/components/language-switch";
import LinkList from "@/features/resident-app/components/link-list";
import LogoutButton from "@/features/resident-app/components/logout-button";
import { allowed, MORE_LINKS } from "@/features/resident-app/nav";
import { getT } from "@/i18n/server";

export default function MorePage() {
    return (
        <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-border" />}>
            <Content />
        </Suspense>
    );
}

async function Content() {
    const [user, { t }] = await Promise.all([getCurrentUser(), getT()]);
    const who = { modules: user?.company?.modules ?? [], permissions: user?.role?.permissions ?? [] };
    return (
        <>
            <PageHeader title={user?.name ?? t("nav.more")} description={user?.email} />
            <LinkList links={MORE_LINKS.filter((l) => allowed(l, who))} t={t}>
                <LanguageSwitch />
                <div className="border-t border-border">
                    <LogoutButton />
                </div>
            </LinkList>
        </>
    );
}
