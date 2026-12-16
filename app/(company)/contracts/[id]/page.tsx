/**
 * File: app/(company)/contracts/[id]/page.tsx
 * URL: /contracts/<id>  (?tab=schedule|cheques|payments|notices)
 * Purpose: One contract (leasing.view, Step 38b-2): status + THE expiry badge (from the API), the API's "tenant moved out"
 *          warning, terms (frozen once signed), parties, place, dates / registration, the renewal chain, documents (only
 *          with contract-documents.view — no thumbnails, every open is audited) and the timeline. Buttons by the flow +
 *          permissions (contract-actions.tsx). Missing, another company's or outside the scope → 404 (the API decides).
 *          Step 39 (tenant leases with rent.view): Schedule, Cheques and Payments tabs, the security deposit card and an
 *          "overdue" badge — features/leasing/rent; without rent.view the page shows the overview only.
 *          Step 40: the "Agent commission" card of a lease (agent editable while DRAFT / SIGNED; the commission itself needs
 *          owner-billing.view); a management agreement links to its owner's statements.
 *          Step 41: the Notices tab — overdue notices emailed to the tenant (rent.view).
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { Banknote, CalendarClock, FileText, History, Handshake, KeyRound, MapPin, PiggyBank, TriangleAlert, Users } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import Tabs from "@/components/ui/tabs";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import { contractAmount } from "@/features/leasing/amounts";
import ContractActions from "@/features/leasing/components/contract-actions";
import ContractDocuments from "@/features/leasing/components/contract-documents";
import ExpiryBadge from "@/features/leasing/components/expiry-badge";
import LeasingTimeline from "@/features/leasing/components/leasing-timeline";
import { getContract, getLeasingFormOptions } from "@/features/leasing/data";
import LeaseCommissionCard from "@/features/leasing/owner-billing/components/lease-commission-card";
import { getCommissions } from "@/features/leasing/owner-billing/data";
import ChequesPanel from "@/features/leasing/rent/components/cheques-panel";
import LeaseDepositCard from "@/features/leasing/rent/components/lease-deposit-card";
import NoticesPanel from "@/features/leasing/rent/components/notices-panel";
import PaymentsPanel from "@/features/leasing/rent/components/payments-panel";
import SchedulePanel from "@/features/leasing/rent/components/schedule-panel";
import { getLeaseMoney, getLeaseNotices } from "@/features/leasing/rent/data";
import { CONTRACT_KIND_LABEL, CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE, FEE_TYPE_LABEL, FREQUENCY_LABEL, SERVICE_LABEL } from "@/features/leasing/tones";
import type { ContractRef } from "@/features/leasing/types";
import { formatMoney, todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

export default function ContractPage({ params, searchParams }: PageProps<"/contracts/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the contract…</p>}>
            <ContractContent params={params} searchParams={searchParams} />
        </Suspense>
    );
}

// A label / value list in a card
function Rows({ rows }: { rows: { label: string; value: React.ReactNode }[] }) {
    return (
        <dl className="divide-y divide-border">
            {rows.map((r) => (
                <div key={r.label} className="flex flex-wrap justify-between gap-2 py-2.5 first:pt-0">
                    <dt className="text-small text-ink-3">{r.label}</dt>
                    <dd className="text-end text-small font-medium text-ink">{r.value}</dd>
                </div>
            ))}
        </dl>
    );
}

// A linked contract (renewal chain)
const ContractLink = ({ c }: { c: ContractRef }) => (
    <>
        <Link href={`/contracts/${c.id}`} className="font-mono text-primary-600 hover:underline">
            {c.code}
        </Link>{" "}
        · {CONTRACT_STATUS_LABEL[c.status]}
    </>
);

async function ContractContent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    const { id } = await params;
    const [contract, tz] = await Promise.all([getContract(id), getTimeZone()]);
    if (!contract) notFound();
    const lease = contract.kind === "TENANT_LEASE";
    // The money of a lease: only with rent.view (the API answers 403 otherwise)
    const [money, notices] = lease && userCan(user, "rent.view") ? await Promise.all([getLeaseMoney(id), getLeaseNotices(id)]) : [];
    const rentCan = { create: userCan(user, "rent.create"), edit: userCan(user, "rent.edit"), approve: userCan(user, "rent.approve") };
    // The agent can change while DRAFT / SIGNED; the commission exists after the activation (owner-billing.view)
    const agentOpen = lease && ["DRAFT", "SIGNED"].includes(contract.status) && userCan(user, "leasing.edit");
    const seesBilling = userCan(user, "owner-billing.view");
    const [agentOptions, commissions] = await Promise.all([agentOpen ? getLeasingFormOptions() : undefined, lease && seesBilling && contract.agent ? getCommissions({ contractId: id }) : []]);
    const billingCan = { create: userCan(user, "owner-billing.create"), edit: userCan(user, "owner-billing.edit"), approve: userCan(user, "owner-billing.approve") };
    const tab = (await searchParams).tab;
    const place = contract.wholeBuilding ? "Whole building" : contract.units.map((u) => u.number).join(", ");
    const can = { edit: userCan(user, "leasing.edit"), approve: userCan(user, "leasing.approve"), create: userCan(user, "leasing.create"), delete: userCan(user, "leasing.delete") };
    const dash = "—";

    // ---------- Card rows ----------
    const terms = lease
        ? [
              { label: "Monthly rent", value: contractAmount(contract) },
              { label: "Payment", value: contract.paymentFrequency ? `${FREQUENCY_LABEL[contract.paymentFrequency]} · ${contract.chequeCount ?? 0} post-dated cheque(s)` : dash },
              { label: "Security deposit", value: contract.depositAmount !== undefined ? formatMoney(contract.depositAmount) : dash },
              { label: "Rent-free months", value: contract.freeMonths > 0 ? `${contract.freeMonths} at the start` : "None" },
          ]
        : [
              { label: "Fee", value: `${contractAmount(contract)}${contract.feeType ? ` (${FEE_TYPE_LABEL[contract.feeType]})` : ""}` },
              { label: "Paid", value: contract.paymentFrequency ? FREQUENCY_LABEL[contract.paymentFrequency] : dash },
              { label: "Services", value: contract.services.length ? contract.services.map((s) => SERVICE_LABEL[s]).join(", ") : dash },
          ];
    const period = [
        { label: "Term", value: <><FormattedDate value={contract.startDate} /> → <FormattedDate value={contract.endDate} /></> },
        { label: "Notice", value: `${contract.noticeMonths} month(s)` },
        { label: "Signed on", value: contract.signedOn ? <FormattedDate value={contract.signedOn} /> : dash },
        { label: "Registration", value: contract.registrationNumber ? <>{contract.registrationNumber}{contract.registrationDate && <> · <FormattedDate value={contract.registrationDate} /></>}</> : <span className="text-warning-ink">Not registered yet</span> },
        { label: lease ? "Moved in" : "Started", value: contract.activatedOn ? <FormattedDate value={contract.activatedOn} /> : dash },
        ...(contract.endedOn ? [{ label: "Ended on", value: <FormattedDate value={contract.endedOn} /> }] : []),
        ...(contract.offer ? [{ label: "From offer", value: <Link href={`/leasing/offers/${contract.offer.id}`} className="font-mono text-primary-600 hover:underline">{contract.offer.code}</Link> }] : []),
        ...(contract.renewalOf ? [{ label: "Renews", value: <ContractLink c={contract.renewalOf} /> }] : []),
        ...(contract.renewal ? [{ label: "Renewed by", value: <ContractLink c={contract.renewal} /> }] : []),
    ];
    const parties = [
        { label: lease ? "Landlord" : "Owner", value: <Link href={`/leasing/parties/${contract.ownerParty.id}`} className="text-primary-600 hover:underline">{contract.ownerParty.name}</Link> },
        ...(contract.tenantParty
            ? [{ label: "Tenant", value: <Link href={`/leasing/parties/${contract.tenantParty.id}`} className="text-primary-600 hover:underline">{contract.tenantParty.name}{contract.tenantParty.contactName && ` (contact ${contract.tenantParty.contactName})`}</Link> }]
            : []),
        ...(lease ? [{ label: "Master Tenant", value: contract.resident ? <Link href={`/users/${contract.resident.id}`} className="text-primary-600 hover:underline">{contract.resident.name}{contract.resident.status === "INACTIVE" && " (moved out)"}</Link> : "Added on move-in" }] : []),
    ];

    const overview = (
        <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
                <SectionCard icon={Banknote} title="Terms" description={contract.status === "DRAFT" ? "Can still change" : "Frozen — renew to change"}>
                    <Rows rows={terms} />
                    {contract.terms && <p className="mt-3 whitespace-pre-line rounded-control bg-bg px-3 py-2 text-small text-ink-2">{contract.terms}</p>}
                    {contract.renewalTerms && (
                        <p className="mt-3 text-small text-ink-2">
                            <span className="font-medium text-ink">Renewal: </span>
                            {contract.renewalTerms}
                        </p>
                    )}
                </SectionCard>

                {/* Personal data: only with contract-documents.view (the API sends no list otherwise) */}
                {contract.documents && (
                    <SectionCard icon={FileText} title="Documents" description="Signed contract, registration, ID copies">
                        <ContractDocuments contractId={contract.id} documents={contract.documents} canEdit={userCan(user, "contract-documents.edit")} />
                    </SectionCard>
                )}

                <SectionCard icon={History} title="Timeline">
                    <LeasingTimeline events={contract.events} />
                </SectionCard>
            </div>

            <div className="space-y-6">
                {money && (
                    <SectionCard icon={PiggyBank} title="Security deposit">
                        <LeaseDepositCard money={money} can={rentCan} />
                    </SectionCard>
                )}
                <SectionCard icon={Users} title="Parties">
                    <Rows rows={parties} />
                    {!lease && seesBilling && (
                        <Link href={`/owner-statements?partyId=${contract.ownerParty.id}`} className="mt-3 inline-block text-small font-medium text-primary-600 hover:underline">
                            Invoices and statements of this owner
                        </Link>
                    )}
                </SectionCard>
                {lease && (contract.agent || agentOptions) && (
                    <SectionCard icon={Handshake} title="Agent commission">
                        <LeaseCommissionCard contract={contract} commission={commissions[0]} options={agentOptions} today={todayKey(tz)} can={billingCan} />
                    </SectionCard>
                )}
                <SectionCard icon={MapPin} title="Place">
                    <Rows rows={[{ label: "Building", value: `${contract.buildingCode} · ${contract.buildingName}` }, { label: contract.wholeBuilding ? "Covers" : "Unit(s)", value: place }]} />
                </SectionCard>
                <SectionCard icon={CalendarClock} title="Dates and registration" description={<>Created by {contract.createdByName} · <FormattedDate value={contract.createdAt} /></>}>
                    <Rows rows={period} />
                    {contract.notes && <p className="mt-3 whitespace-pre-line rounded-control bg-bg px-3 py-2 text-small text-ink-2">{contract.notes}</p>}
                </SectionCard>
            </div>
        </div>
    );

    return (
        <>
            <DetailHeader
                backHref="/contracts"
                title={contract.code}
                subtitle={`${CONTRACT_KIND_LABEL[contract.kind]} · ${place} · ${contract.buildingName}`}
                badges={
                    <>
                        <Badge tone={CONTRACT_STATUS_TONE[contract.status]} dot>
                            {CONTRACT_STATUS_LABEL[contract.status]}
                        </Badge>
                        <ExpiryBadge expiry={contract.expiry} />
                        {money && money.totals.overdue > 0 && <Badge tone="danger">{formatMoney(money.totals.overdue)} overdue</Badge>}
                    </>
                }
                actions={<ContractActions contract={contract} today={todayKey(tz)} can={can} />}
            />

            {/* ---------- Warnings from the API ---------- */}
            {contract.residentWarning && (
                <p role="alert" className="mb-4 flex items-center gap-2 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink">
                    <TriangleAlert className="size-4 shrink-0" />
                    {contract.residentWarning}
                </p>
            )}
            {contract.plannedEndDate && contract.status === "ACTIVE" && (
                <p className="mb-4 flex items-center gap-2 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                    <CalendarClock className="size-4 shrink-0" />
                    <span>
                        Notice given{contract.noticeGivenOn && <> on <FormattedDate value={contract.noticeGivenOn} /></>} — ends on <FormattedDate value={contract.plannedEndDate} />
                        {contract.endReason && ` (${contract.endReason})`}. Terminate it on the move-out day.
                    </span>
                </p>
            )}
            {(contract.status === "TERMINATED" || contract.status === "CANCELLED") && contract.endReason && (
                <p className="mb-4 rounded-control border border-border bg-bg px-4 py-3 text-small text-ink-2">
                    {CONTRACT_STATUS_LABEL[contract.status]}: {contract.endReason}
                </p>
            )}

            {/* ---------- Overview, or overview + money tabs (rent.view) ---------- */}
            {money ? (
                <Tabs
                    defaultId={typeof tab === "string" ? tab : undefined}
                    items={[
                        { id: "overview", label: "Overview", content: overview },
                        { id: "schedule", label: "Schedule", count: money.installments.length || undefined, content: <SchedulePanel money={money} can={rentCan} /> },
                        { id: "cheques", label: "Cheques", count: money.cheques.length || undefined, content: <ChequesPanel money={money} can={rentCan} /> },
                        { id: "payments", label: "Payments", count: money.payments.length || undefined, content: <PaymentsPanel money={money} can={rentCan} /> },
                        ...(notices ? [{ id: "notices", label: "Notices", count: notices.rows.length || undefined, content: <NoticesPanel notices={notices} /> }] : []),
                    ]}
                />
            ) : (
                overview
            )}
        </>
    );
}
