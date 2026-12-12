/**
 * File: app/(company)/users/[id]/page.tsx
 * URL: /users/<resident id>  (?tab=documents | stays → that tab first, e.g. from the dashboard's "Documents expiring")
 * Purpose: Resident detail page (Step 34) — header (name, type, unit, status, portal badge, document alert, ⋯ actions =
 *          the list's row menu: edit, portal access, activate / deactivate, delete) and tabs:
 *          - Profile: contact, ID (number masked), unit, move-in / lease dates, tags, app member, portal access
 *          - Stays: every unit they lived in (move-in → move-out, Step 31)
 *          - Documents: QID / passport / lease… (only with resident-documents.view — personal data; the Auditor role
 *            doesn't have it; upload / edit / delete with resident-documents.edit). The list loads only for those users,
 *            so the API's 403 never breaks the page.
 *          Needs residents.view (the API answers 403 → "No access" page otherwise).
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { KeyRound, MapPin, UserRound } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import Tabs from "@/components/ui/tabs";
import PortalBadge from "@/features/auth/components/portal-badge";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getRoles } from "@/features/roles/data";
import { getBuildings, getLevels, getUnits } from "@/features/locations/data";
import DocumentAlertBadge from "@/features/users/components/document-alert-badge";
import ResidentDocuments from "@/features/users/components/resident-documents";
import ResidentRowActions from "@/features/users/components/resident-row-actions";
import ResidentStays from "@/features/users/components/resident-stays";
import { getResident, getResidentDocuments } from "@/features/users/data";
import { RESIDENT_STATUS_LABEL, RESIDENT_STATUS_TONE, RESIDENT_TYPE_TONE } from "@/features/users/tones";
import { RESIDENT_TYPE_INFO, TENANT_TYPES } from "@/features/users/types";
import { formatDate } from "@/lib/format";

// Page shell: the URL "id" and "tab" are read inside <Suspense> (required by Next.js Cache Components)
export default function ResidentPage({ params, searchParams }: PageProps<"/users/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading user…</p>}>
            <ResidentDetailView params={params} searchParams={searchParams} />
        </Suspense>
    );
}

// "28301234567" → "•••••••4567" (the full number is in the Edit form for residents.edit)
const maskId = (id: string) => (id.length > 4 ? `${"•".repeat(id.length - 4)}${id.slice(-4)}` : "••••");

async function ResidentDetailView({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const [{ id }, query] = await Promise.all([params, searchParams]);
    const resident = await getResident(id);
    if (!resident) notFound();

    // What this user may see / do (the API checks every route again)
    const user = await getCurrentUser();
    const canSeeDocuments = userCan(user, "resident-documents.view");
    const canEditDocuments = userCan(user, "resident-documents.edit");
    const canEdit = userCan(user, "residents.edit");
    const canGrant = userCan(user, "admins.create") && userCan(user, "roles.view");
    const [documents, buildings, levels, units, roles] = await Promise.all([
        canSeeDocuments ? getResidentDocuments(resident.id) : undefined,
        canEdit ? getBuildings() : [],
        canEdit ? getLevels() : [],
        canEdit ? getUnits() : [],
        canGrant ? getRoles() : undefined,
    ]);
    const roleOptions = roles?.filter((r) => r.enabled).map((r) => ({ id: r.id, name: r.name }));

    // Alerts counted from the API's per-document alert (same numbers as the list badge)
    const summary = documents
        ? { total: documents.length, expired: documents.filter((d) => d.alert === "expired").length, expiring: documents.filter((d) => d.alert === "soon").length }
        : null;
    const isTenant = TENANT_TYPES.includes(resident.type);
    const typeLabel = RESIDENT_TYPE_INFO[resident.type].label;
    const tab = typeof query.tab === "string" ? query.tab : undefined;

    return (
        <>
            <DetailHeader
                backHref="/users"
                title={resident.name}
                subtitle={`${resident.unitNumber} • ${resident.levelName} • ${resident.buildingName}`}
                badges={
                    <>
                        <Badge tone={RESIDENT_TYPE_TONE[resident.type]}>{typeLabel}</Badge>
                        <Badge tone={RESIDENT_STATUS_TONE[resident.status]} dot>
                            {RESIDENT_STATUS_LABEL[resident.status]}
                        </Badge>
                        <PortalBadge status={resident.portal} />
                        <DocumentAlertBadge summary={summary} />
                    </>
                }
                // The list's ⋯ menu (Edit, portal access, activate / deactivate, delete → back to the list)
                actions={<ResidentRowActions resident={resident} buildings={buildings} levels={levels} units={units} roles={roleOptions} deletedHref="/users" />}
            />

            <Tabs
                defaultId={tab}
                items={[
                    {
                        id: "profile",
                        label: "Profile",
                        content: (
                            <div className="grid gap-4 lg:grid-cols-2">
                                {/* ---------- Contact + ID ---------- */}
                                <SectionCard icon={UserRound} title="Contact">
                                    <InfoGrid>
                                        <InfoItem label="Phone" value={resident.phone} />
                                        <InfoItem label="Email" value={resident.email ?? "-"} />
                                        <InfoItem label="ID type" value={resident.idType ?? "-"} />
                                        <InfoItem label="ID number" value={resident.idNumber ? maskId(resident.idNumber) : "-"} />
                                        <InfoItem label="Tags" value={resident.tags.length ? resident.tags.join(", ") : "-"} />
                                        <InfoItem label="Mobile app" value={resident.appMember ? "Member" : "Not a member"} />
                                    </InfoGrid>
                                </SectionCard>

                                {/* ---------- Unit + dates ---------- */}
                                <SectionCard icon={MapPin} title="Unit">
                                    <InfoGrid>
                                        <InfoItem label="Unit" value={resident.unitNumber} />
                                        <InfoItem label="Building" value={resident.buildingName} />
                                        <InfoItem label="Move-in date" value={resident.moveInDate ? formatDate(resident.moveInDate) : "-"} />
                                        {resident.moveOutDate && <InfoItem label="Move-out date" value={formatDate(resident.moveOutDate)} />}
                                        {isTenant && <InfoItem label="Lease start" value={resident.leaseStart ? formatDate(resident.leaseStart) : "-"} />}
                                        {isTenant && <InfoItem label="Lease end" value={resident.leaseEnd ? formatDate(resident.leaseEnd) : "-"} />}
                                    </InfoGrid>
                                </SectionCard>

                                {/* ---------- Portal access (actions in the ⋯ menu) ---------- */}
                                <SectionCard icon={KeyRound} title="Portal access" description="Login with the Requester role to send work requests — managed from the ⋯ menu">
                                    <p className="text-body text-ink-2">
                                        {resident.portal === "active"
                                            ? "Has an active login."
                                            : resident.portal === "pending"
                                              ? "Invited — the activation link hasn't been used yet."
                                              : resident.portal === "inactive"
                                                ? "Login removed (kept inactive)."
                                                : "No login."}
                                    </p>
                                </SectionCard>
                            </div>
                        ),
                    },
                    {
                        id: "stays",
                        label: "Stays",
                        count: resident.stays.length,
                        content: <ResidentStays stays={resident.stays} />,
                    },
                    // Personal documents: only with resident-documents.view
                    ...(documents
                        ? [
                              {
                                  id: "documents",
                                  label: "Documents",
                                  count: documents.length,
                                  content: (
                                      <ResidentDocuments
                                          resident={{ id: resident.id, isTenant, leaseStart: resident.leaseStart, leaseEnd: resident.leaseEnd, stays: resident.stays }}
                                          documents={documents}
                                          canEdit={canEditDocuments}
                                      />
                                  ),
                              },
                          ]
                        : []),
                ]}
            />
        </>
    );
}
