/**
 * File: app/(company)/dev/whatsapp/page.tsx
 * URL: /dev/whatsapp
 * Purpose: Development only (Step 44): plays a phone that writes to the company on WhatsApp, with the demo provider. 404 in production; the
 *          API refuses it there too.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import DevSimulator from "@/features/whatsapp/components/dev-simulator";

export default function DevWhatsAppPage() {
    if (process.env.NODE_ENV === "production") notFound();
    return (
        <>
            <PageHeader title="WhatsApp simulator" description="Development only — nothing is sent to a real phone" />
            <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
                <Content />
            </Suspense>
        </>
    );
}

async function Content() {
    if (!userCan(await getCurrentUser(), "whatsapp.edit")) forbidden();
    return <DevSimulator />;
}
