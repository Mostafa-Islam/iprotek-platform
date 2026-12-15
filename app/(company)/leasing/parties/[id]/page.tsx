/**
 * File: app/(company)/leasing/parties/[id]/page.tsx
 * URL: /leasing/parties/<id>
 * Purpose: One owner / tenant (leasing.view, Step 38b): details (ID numbers in full only when the API sends them — users
 *          with leasing.edit; otherwise "•••1234"), the contact person of a company, the address, and its contracts —
 *          management agreements and leases as owner, leases as tenant. Edit / Delete in the header.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { Building, FileText, KeyRound, ReceiptText, UserRound } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import PartyActions from "@/features/leasing/components/party-actions";
import { getParty } from "@/features/leasing/data";
import { getOwnerStatements } from "@/features/leasing/owner-billing/data";
import { INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE } from "@/features/leasing/owner-billing/tones";
import type { OwnerStatementRow } from "@/features/leasing/owner-billing/types";
import { CONTRACT_STATUS_LABEL, CONTRACT_STATUS_TONE, PARTY_TYPE_LABEL } from "@/features/leasing/tones";
import type { PartyContract } from "@/features/leasing/types";
import { formatMoney } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

export default function PartyPage({ params }: PageProps<"/leasing/parties/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading…</p>}>
            <PartyContent params={params} />
        </Suspense>
    );
}

async function PartyContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    const { id } = await params;
    const party = await getParty(id);
    if (!party) notFound();
    const company = party.type === "COMPANY";
    // Owner of a management agreement: invoices and statements (Step 40, owner-billing.view)
    const statements = party.ownerContracts > 0 && userCan(user, "owner-billing.view") ? await getOwnerStatements({ partyId: id }) : [];

    const details: { label: string; value: React.ReactNode }[] = [
        ...(company
            ? [{ label: "CR number", value: party.crNumber ?? "—" }]
            : [{ label: party.idType ?? "ID", value: <span className="font-mono">{party.idNumber ?? "—"}</span> }]),
        { label: "Phone", value: <span dir="ltr">{party.phone}</span> },
        { label: "Email", value: party.email ?? "—" },
        { label: "Arabic name", value: party.nameAr ? <span dir="rtl">{party.nameAr}</span> : "—" },
        { label: "Address", value: [party.city, party.zone && `Zone ${party.zone}`, party.street && `Street ${party.street}`, party.buildingNo && `Building ${party.buildingNo}`].filter(Boolean).join(", ") || "—" },
    ];

    // Owner side split by kind (the owner section: management agreements first), then leases as tenant
    const groups: { title: string; rows: PartyContract[] }[] = [
        { title: "Management agreements (owner)", rows: party.contracts.filter((c) => c.role === "owner" && c.kind === "MANAGEMENT") },
        { title: "Leases as landlord", rows: party.contracts.filter((c) => c.role === "owner" && c.kind === "TENANT_LEASE") },
        { title: "Leases as tenant", rows: party.contracts.filter((c) => c.role === "tenant") },
        { title: "Leases as agent", rows: party.contracts.filter((c) => c.role === "agent") },
    ].filter((g) => g.rows.length > 0);

    return (
        <>
            <DetailHeader
                backHref="/leasing/parties"
                title={party.name}
                subtitle={`${party.code} · ${PARTY_TYPE_LABEL[party.type]}`}
                badges={
                    <>
                        <Badge tone={party.status === "ACTIVE" ? "success" : "neutral"} dot>
                            {party.status === "ACTIVE" ? "Active" : "Inactive"}
                        </Badge>
                        {party.isAgent && <Badge tone="indigo">Agent / broker</Badge>}
                    </>
                }
                actions={<PartyActions party={party} canEdit={userCan(user, "leasing.edit")} canDelete={userCan(user, "leasing.delete")} />}
            />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6">
                    <SectionCard icon={company ? Building : UserRound} title="Details" description={party.idNumbersMasked ? "ID numbers are partly hidden" : undefined}>
                        <dl className="divide-y divide-border">
                            {details.map((d) => (
                                <div key={d.label} className="flex justify-between gap-3 py-2 first:pt-0">
                                    <dt className="text-small text-ink-3">{d.label}</dt>
                                    <dd className="text-end text-small font-medium text-ink">{d.value}</dd>
                                </div>
                            ))}
                        </dl>
                        {party.notes && <p className="mt-3 whitespace-pre-line rounded-control bg-bg px-3 py-2 text-small text-ink-2">{party.notes}</p>}
                    </SectionCard>

                    {/* Company: the contact person (becomes the Master Tenant on a lease) */}
                    {company && (
                        <SectionCard icon={UserRound} title="Contact person" description="Becomes the Master Tenant on a lease">
                            <dl className="space-y-2 text-small">
                                <div className="flex justify-between gap-3">
                                    <dt className="text-ink-3">Name</dt>
                                    <dd className="font-medium text-ink">{party.contactName ?? "—"}</dd>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <dt className="text-ink-3">Phone</dt>
                                    <dd dir="ltr" className="font-medium text-ink">{party.contactPhone ?? "—"}</dd>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <dt className="text-ink-3">{party.contactIdType ?? "ID"}</dt>
                                    <dd className="font-mono font-medium text-ink">{party.contactIdNumber ?? "—"}</dd>
                                </div>
                            </dl>
                        </SectionCard>
                    )}
                </div>

                {/* ---------- Contracts ---------- */}
                <div className="space-y-6 lg:col-span-2">
                    <SectionCard icon={FileText} title="Contracts">
                        {groups.length === 0 ? (
                            <p className="text-small text-ink-3">No contracts yet.</p>
                        ) : (
                            <div className="space-y-5">
                                {groups.map((g) => (
                                    <div key={g.title}>
                                        <h3 className="mb-2 text-small font-semibold text-ink-2">{g.title}</h3>
                                        <ul className="divide-y divide-border rounded-control border border-border">
                                            {g.rows.map((c) => (
                                                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
                                                    <div>
                                                        <Link href={`/contracts/${c.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                                            {c.code}
                                                        </Link>
                                                        <p className="text-caption text-ink-3">
                                                            {c.buildingName}
                                                            {c.unitNumbers.length > 0 ? ` · ${c.unitNumbers.join(", ")}` : c.kind === "MANAGEMENT" ? " · whole building" : ""} · <FormattedDate value={c.startDate} /> → <FormattedDate value={c.endDate} />
                                                        </p>
                                                    </div>
                                                    <Badge tone={CONTRACT_STATUS_TONE[c.status]} dot>
                                                        {CONTRACT_STATUS_LABEL[c.status]}
                                                    </Badge>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        )}
                    </SectionCard>

                    {/* ---------- Invoices and statements (owners) ---------- */}
                    {statements.length > 0 && <OwnerBillingCard statements={statements} partyId={id} />}
                </div>
            </div>
        </>
    );
}

// The owner's last 6 periods: invoice, statement, net — the full lists open filtered on this owner
function OwnerBillingCard({ statements, partyId }: { statements: OwnerStatementRow[]; partyId: string }) {
    return (
        <SectionCard icon={ReceiptText} title="Invoices and statements">
            <ul className="divide-y divide-border rounded-control border border-border">
                {statements.slice(0, 6).map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-small">
                        <div>
                            <Link href={`/owner-invoices/${s.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                {s.code}
                            </Link>
                            <p className="text-caption text-ink-3">
                                {s.buildingName} · <FormattedDate value={s.periodStart} /> → <FormattedDate value={s.periodEnd} />
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Link href={`/owner-statements/${s.id}`} className="text-ink-2 hover:underline">
                                Net {formatMoney(s.statement.net)}
                                {s.remittance && " · paid"}
                            </Link>
                            <Badge tone={INVOICE_STATUS_TONE[s.status]} dot>
                                {INVOICE_STATUS_LABEL[s.status]}
                            </Badge>
                        </div>
                    </li>
                ))}
            </ul>
            <p className="mt-3 flex gap-4 text-small font-medium">
                <Link href={`/owner-invoices?partyId=${partyId}`} className="text-primary-600 hover:underline">
                    All invoices
                </Link>
                <Link href={`/owner-statements?partyId=${partyId}`} className="text-primary-600 hover:underline">
                    All statements
                </Link>
            </p>
        </SectionCard>
    );
}
