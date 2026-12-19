/**
 * File: app/(company)/booking/page.tsx
 * URL: /booking
 * Purpose: "Book" tab of the resident app (Step 44): facilities, services and classes in one place, and what I already booked.
 */
import { Suspense } from "react";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser } from "@/features/auth/data";
import LinkList from "@/features/resident-app/components/link-list";
import { allowed, BOOK_LINKS } from "@/features/resident-app/nav";
import { getT } from "@/i18n/server";

export default function BookingPage() {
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
            <PageHeader title={t("nav.book")} description={t("book.text")} />
            <LinkList links={BOOK_LINKS.filter((l) => allowed(l, who))} t={t} />
        </>
    );
}
