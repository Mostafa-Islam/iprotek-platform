/**
 * File: app/(company)/newsletters/[id]/page.tsx
 * URL: /newsletters/<newsletter id>
 * Purpose: One newsletter / memo for the office (newsletters.view, Step 42). Draft / scheduled: the email as it goes out, attachments,
 *          audience; Send test to me, Schedule, Send now. Sent: the delivery summary and the recipients. Outside the user's scope
 *          → 404 page.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { Eye, MailCheck, MailWarning, MailX, Newspaper, UsersRound } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import StatCard from "@/components/ui/stat-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import NewsletterActions, { ScheduleNote } from "@/features/communication/components/newsletter-actions";
import NewsletterFiles from "@/features/communication/components/newsletter-files";
import { RecipientsTable } from "@/features/communication/components/newsletters-table";
import { AudienceCard } from "@/features/communication/components/parts";
import { getCommunicationOptions, getNewsletter, getNewsletterPreview } from "@/features/communication/data";
import { NEWSLETTER_KIND_LABEL, NEWSLETTER_STATUS_LABEL, NEWSLETTER_STATUS_TONE } from "@/features/communication/types";
import { hasModule } from "@/lib/permissions";

// Page shell: the URL is read inside <Suspense> (Cache Components)
export default function NewsletterPage({ params }: PageProps<"/newsletters/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading newsletter…</p>}>
            <NewsletterDetailView params={params} />
        </Suspense>
    );
}

async function NewsletterDetailView({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!hasModule(user, "communication")) return <EmptyState icon={Newspaper} title="Module not enabled" description="Communication isn't part of your company's subscription." />;
    if (!userCan(user, "newsletters.view")) forbidden();

    const can = { create: userCan(user, "newsletters.create"), edit: userCan(user, "newsletters.edit"), delete: userCan(user, "newsletters.delete"), approve: userCan(user, "newsletters.approve") };
    const [n, preview] = await Promise.all([getNewsletter(id), getNewsletterPreview(id)]);
    if (!n || !preview) notFound();
    const canEdit = can.edit && n.status === "DRAFT";
    const options = canEdit ? await getCommunicationOptions() : undefined;
    const d = n.delivery;
    const notEmailed = d ? d.noEmail + d.emailOff : 0;

    return (
        <>
            <DetailHeader
                backHref="/newsletters"
                title={n.title}
                badges={
                    <>
                        <Badge tone={NEWSLETTER_STATUS_TONE[n.status]} dot>
                            {NEWSLETTER_STATUS_LABEL[n.status]}
                        </Badge>
                        <Badge>{NEWSLETTER_KIND_LABEL[n.kind]}</Badge>
                        <span className="text-small">
                            {n.sentAt ? (
                                <>
                                    Sent <FormattedDate value={n.sentAt} time /> by {n.sentByName}
                                </>
                            ) : (
                                <>Written by {n.createdByName}</>
                            )}
                        </span>
                    </>
                }
                actions={<NewsletterActions newsletter={n} count={preview} emailsOn={preview.emailsOn} can={can} options={options} />}
            />
            <ScheduleNote newsletter={n} />

            {/* ---------- Delivery summary (sent only) ---------- */}
            {d && (
                <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard icon={UsersRound} label="In Messages" value={d.residents} caption={`${d.read} residents read it`} />
                    <StatCard icon={MailCheck} label="Emails sent" value={d.sent} caption={d.waiting ? `${d.waiting} still waiting` : "Nothing waiting"} tone="success" />
                    <StatCard icon={MailWarning} label="Emails failed" value={d.failed} caption={d.failed ? "See Settings → Email Log" : "None"} tone={d.failed ? "danger" : "success"} />
                    <StatCard icon={MailX} label="Not emailed" value={notEmailed} caption={d.emailOff ? `Email was off for ${d.emailOff}, ${d.noEmail} without an address` : `${d.noEmail} without an address`} tone={notEmailed ? "warning" : "success"} />
                </div>
            )}

            <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
                <SectionCard icon={Eye} title={n.status === "SENT" ? "The email" : "Preview"} description={<>Subject: {preview.subject}</>}>
                    {/* The email's own HTML in a sandbox: no scripts, no access to this page */}
                    <iframe title="Email preview" srcDoc={preview.html} sandbox="allow-popups" className="h-128 w-full rounded-control border border-border bg-white" />
                </SectionCard>
                <div className="space-y-6">
                    <AudienceCard audience={n.audience} note={n.status === "SENT" ? "The list was fixed when it was sent" : "Whoever lives there when it is sent"} />
                    <NewsletterFiles newsletterId={n.id} files={n.files} canEdit={canEdit} />
                </div>
            </div>

            {d && (
                <div className="mt-8">
                    <RecipientsTable data={n.recipients} />
                    {d.residents > n.recipients.length && <p className="mt-2 text-caption text-ink-3">The first {n.recipients.length} of {d.residents} are listed.</p>}
                </div>
            )}
        </>
    );
}
