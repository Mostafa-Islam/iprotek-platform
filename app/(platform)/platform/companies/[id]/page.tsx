/**
 * File: app/(platform)/platform/companies/[id]/page.tsx
 * URL: /platform/companies/<id>
 * Purpose: Super Admin portal — one company: header (code, status) with Edit / Suspend or Activate /
 *          Enter company (by the platform role), and tabs Profile, Modules (subscriptions), Usage, Admins
 *          and Support access (visits + their requests).
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Ban, Boxes, Building, Building2, DoorOpen, HardHat, MapPin, UserCog, Users, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import StatCard from "@/components/ui/stat-card";
import Tabs from "@/components/ui/tabs";
import { getPlatformUser, platformCan } from "@/features/auth/data";
import CompanyActions from "@/features/platform/components/company-actions";
import CompanyAdmins from "@/features/platform/components/company-admins";
import CompanyModules from "@/features/platform/components/company-modules";
import SupportLog from "@/features/platform/components/support-log";
import { getCompany, getSupportLog } from "@/features/platform/data";
import { COMPANY_STATUS_LABEL, COMPANY_STATUS_TONE } from "@/features/platform/tones";
import type { CompanyPermissions } from "@/features/platform/types";

export default function PlatformCompanyPage({ params }: PageProps<"/platform/companies/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading company…</p>}>
            <CompanyDetailContent params={params} />
        </Suspense>
    );
}

async function CompanyDetailContent({ params }: Pick<PageProps<"/platform/companies/[id]">, "params">) {
    const { id } = await params;
    const [company, visits, user] = await Promise.all([getCompany(id), getSupportLog(id), getPlatformUser()]);
    if (!company) notFound();

    // What this platform role may do here
    const can: CompanyPermissions = {
        create: platformCan(user, "platform.companies.create"),
        edit: platformCan(user, "platform.companies.edit"),
        suspend: platformCan(user, "platform.companies.suspend"),
        modules: platformCan(user, "platform.companies.modules"),
        enter: platformCan(user, "platform.companies.enter"),
        testEmail: platformCan(user, "platform.email.test"), // Step 41
        mode: user?.platform?.role === "OWNER" ? "FULL" : "READ_ONLY",
    };
    const address = [company.buildingNo && `Building ${company.buildingNo}`, company.street, company.zone && `Zone ${company.zone}`, company.city].filter(Boolean).join(", ");
    const u = company.usage;

    return (
        <>
            <DetailHeader
                backHref="/platform/companies"
                title={company.name}
                subtitle={company.nameAr ? `${company.code} • ${company.nameAr}` : company.code}
                badges={
                    <Badge tone={COMPANY_STATUS_TONE[company.status]} dot>
                        {COMPANY_STATUS_LABEL[company.status]}
                    </Badge>
                }
                actions={<CompanyActions company={company} can={can} />}
            />

            {/* Suspended → why and since when */}
            {company.status === "INACTIVE" && (
                <p role="status" className="mb-5 flex items-center gap-2 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink">
                    <Ban className="size-4 shrink-0" />
                    Suspended{company.suspendedAt && <> on <FormattedDate value={company.suspendedAt} /></>}
                    {company.suspendedReason && ` — ${company.suspendedReason}`}. Its users can&apos;t log in.
                </p>
            )}

            <Tabs
                items={[
                    {
                        id: "profile",
                        label: "Profile",
                        content: (
                            <div className="grid gap-5 lg:grid-cols-2">
                                <SectionCard icon={Building} title="Company">
                                    <InfoGrid>
                                        <InfoItem label="Code" value={company.code} />
                                        <InfoItem label="CR Number" value={company.crNumber} />
                                        <InfoItem label="Contact" value={company.contactName} />
                                        <InfoItem label="Email" value={company.contactEmail} />
                                        <InfoItem label="Phone" value={company.phone && <span dir="ltr">{company.phone}</span>} />
                                        <InfoItem label="Created" value={<FormattedDate value={company.createdAt} />} />
                                    </InfoGrid>
                                </SectionCard>
                                <SectionCard icon={MapPin} title="Address & Time Zone" description="Qatar National Address">
                                    <InfoGrid>
                                        <InfoItem label="Address" value={address || null} />
                                        <InfoItem label="Time zone" value={company.timeZone} />
                                    </InfoGrid>
                                </SectionCard>
                            </div>
                        ),
                    },
                    {
                        id: "modules",
                        label: "Modules",
                        count: company.modules.filter((m) => m.active).length,
                        content: <CompanyModules companyId={company.id} modules={company.modules} assistantKeyAllowed={company.assistantKeyAllowed} canEdit={can.modules} />,
                    },
                    {
                        id: "usage",
                        label: "Usage",
                        content: (
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                <StatCard icon={Building2} label="Buildings" value={u.buildings} caption={`${u.units} units`} tone="indigo" />
                                <StatCard icon={Users} label="Residents" value={u.residents} tone="teal" />
                                <StatCard icon={HardHat} label="Staff" value={u.staff} tone="purple" />
                                <StatCard icon={UserCog} label="Logins" value={u.users} caption={`${u.portalLogins} staff / resident portal`} tone="primary" />
                                <StatCard icon={Boxes} label="Assets" value={u.assets} tone="success" />
                                <StatCard icon={Wrench} label="Open work orders" value={u.openWorkOrders} tone="warning" />
                            </div>
                        ),
                    },
                    { id: "admins", label: "Admins", count: company.admins.length, content: <CompanyAdmins companyId={company.id} admins={company.admins} canEdit={can.edit} /> },
                    {
                        id: "support",
                        label: "Support access",
                        count: visits.length,
                        content: (
                            <div className="space-y-3">
                                <p className="flex items-center gap-2 text-small text-ink-3">
                                    <DoorOpen className="size-4" />
                                    Visits made with “Enter company”: every request is logged (method, page, result — no data sent).
                                </p>
                                <SupportLog visits={visits} />
                            </div>
                        ),
                    },
                ]}
            />
        </>
    );
}
