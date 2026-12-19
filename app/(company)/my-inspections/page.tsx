/**
 * File: app/(company)/my-inspections/page.tsx
 * URL: /my-inspections
 * Purpose: "My Forms" for residents (my-inspections.view, Step 43): their own closed move-in / move-out forms as PDFs — open or download.
 *          Nobody else's, and nothing that isn't closed yet (the API decides).
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { ClipboardCheck, Download, FileText } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getMyForms } from "@/features/services/data";
import { myFormPdfUrl } from "@/features/services/paths";
import { KIND_LABEL } from "@/features/services/tones";
import { hasModule } from "@/lib/permissions";
import { Tx } from "@/i18n/tx";

const button = "inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function MyFormsPage() {
    return (
        <>
            <PageHeader title="My Forms" description="The signed move-in and move-out forms of your unit" />
            <Suspense fallback={<p className="text-ink-3"><Tx>Loading your forms…</Tx></p>}>
                <MyFormsContent />
            </Suspense>
        </>
    );
}

async function MyFormsContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "services")) return <EmptyState icon={ClipboardCheck} title="Not available" description="Forms aren't part of your building's portal yet." />;
    if (!userCan(user, "my-inspections.view")) forbidden();
    const { resident, forms } = await getMyForms();
    if (!resident) return <EmptyState icon={ClipboardCheck} title="For residents" description="This page lists a resident's own forms. Office staff use the Move-in / Move-out page." />;
    if (forms.length === 0) return <EmptyState icon={ClipboardCheck} title="No signed forms yet" description="Your form appears here when you and the office have signed it." />;

    return (
        <ul className="space-y-3">
            {forms.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-5 shadow-card">
                    <div>
                        <p className="font-semibold text-ink">
                            <Tx>{KIND_LABEL[f.kind]} form — {f.unitNumber}</Tx>
                        </p>
                        <p className="text-caption text-ink-3">
                            <span className="font-mono">{f.code}</span> · {f.buildingName}
                            {f.closedAt && (
                                <>
                                    <Tx>{" "}
                                    · closed</Tx> <FormattedDate value={f.closedAt} />
                                </>
                            )}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <a href={myFormPdfUrl(f.id)} target="_blank" rel="noreferrer" className={button}>
                            <FileText className="size-4" /> <Tx>Open</Tx>
                        </a>
                        <a href={`${myFormPdfUrl(f.id)}?download=1`} className={button}>
                            <Download className="size-4" /> <Tx>Download</Tx>
                        </a>
                    </div>
                </li>
            ))}
        </ul>
    );
}
