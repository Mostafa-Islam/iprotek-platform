/**
 * File: app/(company)/leasing/offers/[id]/page.tsx
 * URL: /leasing/offers/<id>
 * Purpose: One offer = the approval screen (leasing.view, Step 38b): terms next to the unit's asking rent (below asking /
 *          free months highlighted), "valid until" (passed = from the API), the decision, the enquiry, the contract made
 *          from it, timeline; buttons by the flow + permissions (Approve / Reject need leasing.approve; four-eyes) and
 *          "Create contract" on an accepted offer (leasing.create, Step 38b-2). With rent.view the booking deposit card
 *          (Step 39) on an accepted offer, or when there is one.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { Banknote, FileText, History, KeyRound, PiggyBank, UserRoundSearch } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import SectionCard from "@/components/ui/section-card";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import LeasingTimeline from "@/features/leasing/components/leasing-timeline";
import ContractFromOfferButton from "@/features/leasing/components/contract-from-offer-button";
import OfferActions from "@/features/leasing/components/offer-actions";
import OfferTerms from "@/features/leasing/components/offer-terms";
import { getLeasingFormOptions, getOffer } from "@/features/leasing/data";
import { CONTRACT_STATUS_LABEL, ENQUIRY_STATUS_LABEL, OFFER_STATUS_LABEL, OFFER_STATUS_TONE } from "@/features/leasing/tones";
import OfferDepositCard from "@/features/leasing/rent/components/offer-deposit-card";
import { getOfferDeposit } from "@/features/leasing/rent/data";
import { todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

export default function OfferPage({ params }: PageProps<"/leasing/offers/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the offer…</p>}>
            <OfferContent params={params} />
        </Suspense>
    );
}

async function OfferContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    const { id } = await params;
    const [offer, options] = await Promise.all([getOffer(id), getLeasingFormOptions()]);
    if (!offer) notFound();
    const [booking, tz] = await Promise.all([userCan(user, "rent.view") ? getOfferDeposit(id) : undefined, getTimeZone()]);

    const can = {
        edit: userCan(user, "leasing.edit"),
        approve: userCan(user, "leasing.approve"),
        create: userCan(user, "leasing.create"),
        delete: userCan(user, "leasing.delete"),
        fourEyes: options?.defaults.fourEyes ?? true,
    };

    return (
        <>
            <DetailHeader
                backHref="/leasing/offers"
                title={`Offer ${offer.code}`}
                subtitle={`${offer.unitNumber} · ${offer.buildingName} · ${offer.enquiry.prospectName}`}
                badges={
                    <>
                        <Badge tone={OFFER_STATUS_TONE[offer.status]} dot>
                            {OFFER_STATUS_LABEL[offer.status]}
                        </Badge>
                        {offer.expired && <Badge tone="danger">Past “valid until”</Badge>}
                    </>
                }
                actions={
                    <div className="flex flex-col items-end gap-2">
                        {/* Accepted, no contract yet → make the lease (leasing.create) */}
                        {offer.status === "ACCEPTED" && !offer.contract && can.create && options && <ContractFromOfferButton offer={offer} options={options} />}
                        <OfferActions offer={offer} options={options} can={can} />
                    </div>
                }
            />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <SectionCard icon={Banknote} title="Terms" description={offer.unitType + (offer.areaSqm !== undefined ? ` · ${offer.areaSqm} m²` : "")}>
                        <OfferTerms offer={offer} />
                    </SectionCard>
                </div>

                <div className="space-y-6">
                    {/* ---------- Enquiry + contract ---------- */}
                    <SectionCard icon={UserRoundSearch} title="Enquiry">
                        <div className="space-y-1 text-small">
                            <Link href={`/leasing/enquiries/${offer.enquiry.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                {offer.enquiry.code}
                            </Link>
                            <p className="text-ink">{offer.enquiry.prospectName}</p>
                            <p dir="ltr" className="text-ink-2 text-start">{offer.enquiry.prospectPhone}</p>
                            <p className="text-ink-3">
                                {ENQUIRY_STATUS_LABEL[offer.enquiry.status]}
                                {offer.enquiry.assignedToName && ` · officer ${offer.enquiry.assignedToName}`}
                            </p>
                        </div>
                    </SectionCard>
                    {offer.contract && (
                        <SectionCard icon={FileText} title="Contract">
                            <p className="text-small">
                                <Link href={`/contracts/${offer.contract.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                    {offer.contract.code}
                                </Link>{" "}
                                · {CONTRACT_STATUS_LABEL[offer.contract.status]}
                            </p>
                        </SectionCard>
                    )}

                    {/* ---------- Booking deposit (rent.view) ---------- */}
                    {booking && (booking.canReceive || booking.deposit) && (
                        <SectionCard icon={PiggyBank} title="Booking deposit">
                            <OfferDepositCard
                                offerId={offer.id}
                                offerCode={offer.code}
                                prospectName={offer.enquiry.prospectName}
                                money={booking}
                                today={todayKey(tz)}
                                can={{ create: userCan(user, "rent.create"), edit: userCan(user, "rent.edit"), approve: userCan(user, "rent.approve") }}
                            />
                        </SectionCard>
                    )}

                    {/* ---------- Timeline ---------- */}
                    <SectionCard icon={History} title="Timeline">
                        <LeasingTimeline events={offer.events} />
                    </SectionCard>
                </div>
            </div>
        </>
    );
}
