/**
 * File: components/layout/demo-banner.tsx
 * Purpose: DEMO_MODE=on (staging / demo server, Step 45): a thin strip on every page — office, resident app, Super Admin, login — saying the
 *          data is for testing and emails don't reach real people (English + Arabic, the resident app is bilingual), plus a "noindex" tag.
 *          Read per request (connection()), so one image works with the switch on or off. Rendered by the root layout inside <Suspense>.
 */
import { connection } from "next/server";
import { isDemoMode } from "@/lib/demo-mode";

export default async function DemoBanner() {
    await connection(); // the server's setting now, not at build time
    if (!isDemoMode()) return null;
    return (
        <>
            {/* Search engines never list the demo; React moves this tag into <head> */}
            <meta name="robots" content="noindex, nofollow" />
            {/* ---------- Strip ---------- */}
            <p role="note" className="bg-warning-soft px-4 py-1 text-center text-caption font-medium text-warning-ink">
                Demo environment — test data, emails are not sent to real people
                <span lang="ar" dir="rtl" className="ms-2 font-[family-name:var(--font-noto-arabic)]">
                    · بيئة تجريبية — بيانات اختبار، ولا تُرسل الرسائل إلى أشخاص حقيقيين
                </span>
            </p>
        </>
    );
}
