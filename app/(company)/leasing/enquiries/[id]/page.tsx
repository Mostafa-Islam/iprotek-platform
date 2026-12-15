/**
 * File: app/(company)/leasing/enquiries/[id]/page.tsx
 * URL: /leasing/enquiries/<id>
 * Purpose: One enquiry (leasing.view, Step 38b): prospect details, offers (+ "Draft offer" while open, leasing.create),
 *          viewings (add / outcome, leasing.edit), timeline; header buttons Edit / Back to viewing / Mark lost / Delete.
 *          Missing, another company's or outside the scope → 404 (the API decides).
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { CalendarCheck, FileSignature, History, KeyRound, UserRound } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import DraftOfferButton from "@/features/leasing/components/draft-offer-button";
import EnquiryActions from "@/features/leasing/components/enquiry-actions";
import LeasingTimeline from "@/features/leasing/components/leasing-timeline";
import ViewingsCard from "@/features/leasing/components/viewings-card";
import { getEnquiry, getLeasingFormOptions } from "@/features/leasing/data";
import { OPEN_ENQUIRY_STATUSES } from "@/features/leasing/status";
import { ENQUIRY_STATUS_LABEL, ENQUIRY_STATUS_TONE, OFFER_STATUS_LABEL, OFFER_STATUS_TONE, SOURCE_LABEL } from "@/features/leasing/tones";
import { formatMoney, todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

export default function EnquiryPage({ params }: PageProps<"/leasing/enquiries/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the enquiry…</p>}>
            <EnquiryContent params={params} />
        </Suspense>
    );
}

async function EnquiryContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    const { id } = await params;
    const canEdit = userCan(user, "leasing.edit");
    const canCreate = userCan(user, "leasing.create");
    const [enquiry, options, tz] = await Promise.all([getEnquiry(id), canEdit || canCreate ? getLeasingFormOptions() : undefined, getTimeZone()]);
    if (!enquiry) notFound();
    const open = OPEN_ENQUIRY_STATUSES.includes(enquiry.status);

    // Units for viewings: every unit of the building (form options), else the ones they liked
    const buildingUnits = options ? options.units.filter((u) => u.buildingId === enquiry.buildingId) : enquiry.units;

    const details: { label: string; value: React.ReactNode }[] = [
        { label: "Phone", value: <span dir="ltr">{enquiry.prospectPhone}</span> },
        { label: "Email", value: enquiry.prospectEmail ?? "—" },
        { label: "Building", value: `${enquiry.buildingCode} · ${enquiry.buildingName}` },
        { label: "Units they like", value: enquiry.units.length ? enquiry.units.map((u) => u.number).join(", ") : "—" },
        { label: "Budget", value: enquiry.budgetMonthly !== undefined ? `${formatMoney(enquiry.budgetMonthly)} / month` : "—" },
        { label: "Wanted from", value: enquiry.wantedFrom ? <FormattedDate value={enquiry.wantedFrom} /> : "—" },
        { label: "Unit type", value: enquiry.unitType ?? "—" },
        { label: "Source", value: enquiry.agentParty || (enquiry.source === "AGENT" && enquiry.agentName) ? `${SOURCE_LABEL[enquiry.source]}: ${enquiry.agentParty?.name ?? enquiry.agentName}` : SOURCE_LABEL[enquiry.source] },
        { label: "Leasing officer", value: enquiry.assignedToName ?? "Not assigned" },
        { label: "Party", value: enquiry.party ? <Link href={`/leasing/parties/${enquiry.party.id}`} className="text-primary-600 hover:underline">{enquiry.party.code} · {enquiry.party.name}</Link> : "—" },
    ];

    return (
        <>
            <DetailHeader
                backHref="/leasing"
                title={enquiry.prospectName}
                subtitle={`${enquiry.code} · ${enquiry.buildingName}`}
                badges={
                    <Badge tone={ENQUIRY_STATUS_TONE[enquiry.status]} dot>
                        {ENQUIRY_STATUS_LABEL[enquiry.status]}
                    </Badge>
                }
                actions={<EnquiryActions enquiry={enquiry} options={options} canEdit={canEdit} canDelete={userCan(user, "leasing.delete")} />}
            />

            {enquiry.status === "LOST" && enquiry.lostReason && (
                <p className="mb-5 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink">Lost: {enquiry.lostReason}</p>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    {/* ---------- Offers ---------- */}
                    <SectionCard icon={FileSignature} title="Offers" description="Terms for one unit — approved, then accepted by the prospect">
                        <div className="space-y-3">
                            {open && canCreate && options && <DraftOfferButton enquiry={enquiry} options={options} />}
                            {enquiry.offers.length === 0 ? (
                                <p className="text-small text-ink-3">No offers yet.</p>
                            ) : (
                                <ul className="divide-y divide-border">
                                    {enquiry.offers.map((o) => (
                                        <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                            <div>
                                                <Link href={`/leasing/offers/${o.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                                    {o.code}
                                                </Link>
                                                <p className="text-small text-ink-2">
                                                    {o.unitNumber} · {formatMoney(o.monthlyRent)} / month · <FormattedDate value={o.startDate} /> → <FormattedDate value={o.endDate} />
                                                </p>
                                                {o.contract && (
                                                    <p className="text-caption text-ink-3">
                                                        Contract{" "}
                                                        <Link href={`/contracts/${o.contract.id}`} className="font-mono text-primary-600 hover:underline">
                                                            {o.contract.code}
                                                        </Link>
                                                    </p>
                                                )}
                                            </div>
                                            <Badge tone={OFFER_STATUS_TONE[o.status]} dot>
                                                {OFFER_STATUS_LABEL[o.status]}
                                            </Badge>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </SectionCard>

                    {/* ---------- Viewings ---------- */}
                    <SectionCard icon={CalendarCheck} title="Viewings">
                        <ViewingsCard enquiryId={enquiry.id} viewings={enquiry.viewings} units={buildingUnits} today={todayKey(tz)} canEdit={canEdit && open} />
                    </SectionCard>
                </div>

                <div className="space-y-6">
                    {/* ---------- Details ---------- */}
                    <SectionCard icon={UserRound} title="Prospect" description={<>Added by {enquiry.createdByName} · <FormattedDate value={enquiry.createdAt} /></>}>
                        <dl className="divide-y divide-border">
                            {details.map((d) => (
                                <div key={d.label} className="flex justify-between gap-3 py-2 first:pt-0">
                                    <dt className="text-small text-ink-3">{d.label}</dt>
                                    <dd className="text-end text-small font-medium text-ink">{d.value}</dd>
                                </div>
                            ))}
                        </dl>
                        {enquiry.notes && <p className="mt-3 whitespace-pre-line rounded-control bg-bg px-3 py-2 text-small text-ink-2">{enquiry.notes}</p>}
                    </SectionCard>

                    {/* ---------- Timeline ---------- */}
                    <SectionCard icon={History} title="Timeline">
                        <LeasingTimeline events={enquiry.events} />
                    </SectionCard>
                </div>
            </div>
        </>
    );
}
