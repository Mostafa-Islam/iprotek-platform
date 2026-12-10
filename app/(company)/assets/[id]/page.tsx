/**
 * File: app/(company)/assets/[id]/page.tsx
 * URL: /assets/<asset id>
 * Purpose: Asset detail page — header (code, category, status, criticality, Edit), 4 stat cards
 *          and tabs: Overview, Work Orders (open ones + "Add Work Order" preset to this asset),
 *          PPM (plans covering the asset + next due date, "Add PPM Plan" preset to this asset),
 *          Parts (compatible parts + parts used on its work orders, "Add Part" preset to this asset),
 *          Maintenance History (completed / closed work orders), Change History (audit log of the asset: who changed
 *          what, before → after; only with "audit-log.view"), Files (photos + PDF documents, Step 29; main photo
 *          also as the header thumbnail).
 *          Work orders load only with "work-orders.view", PPM plans only with "ppm.view", parts only with
 *          "spare-parts.view" (the API scopes the work orders).
 */
import FormattedDate from "@/components/ui/formatted-date";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarClock, CalendarRange, FileText, History, MapPin, Package, ScrollText, ShieldCheck, Wallet, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import StatCard from "@/components/ui/stat-card";
import Tabs from "@/components/ui/tabs";
import Can from "@/features/auth/components/can";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AuditLogTable from "@/features/audit-log/components/audit-log-table";
import { getEntityHistory } from "@/features/audit-log/data";
import { getBuildings, getLevels, getUnits } from "@/features/locations/data";
import AssetOverview from "@/features/maintenance/components/asset-overview";
import EditAssetButton from "@/features/maintenance/components/edit-asset-button";
import AssetFiles from "@/features/maintenance/components/asset-files";
import AssetThumb from "@/features/maintenance/components/asset-thumb";
import { categoriesFromAssets, getAsset, getAssetFiles, getCategories } from "@/features/maintenance/data";
import { ASSET_STATUS_LABEL, ASSET_STATUS_TONE, CRITICALITY_LABEL, CRITICALITY_TONE } from "@/features/maintenance/tones";
import AddPartButton from "@/features/maintenance/parts/components/add-part-button";
import PartUsageTable from "@/features/maintenance/parts/components/part-usage-table";
import PartsTable from "@/features/maintenance/parts/components/parts-table";
import { getPartFormOptions, getParts, getPartUsage } from "@/features/maintenance/parts/data";
import AddPpmButton from "@/features/maintenance/ppm/components/add-ppm-button";
import PpmTable from "@/features/maintenance/ppm/components/ppm-table";
import { getPpmFormOptions, getPpmPlans } from "@/features/maintenance/ppm/data";
import AddWorkOrderButton from "@/features/maintenance/work-orders/components/add-work-order-button";
import WorkOrdersTable from "@/features/maintenance/work-orders/components/work-orders-table";
import { getWorkOrderFormOptions, getWorkOrders } from "@/features/maintenance/work-orders/data";
import { OPEN_STATUSES } from "@/features/maintenance/work-orders/status";
import { formatDate, formatMoney } from "@/lib/format";

// Page shell: the URL "id" is read inside <Suspense> (required by Next.js Cache Components)
export default function AssetDetailPage({ params }: PageProps<"/assets/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading asset…</p>}>
            <AssetDetail params={params} />
        </Suspense>
    );
}

// Loads the asset (+ the Edit form lists when allowed) and renders the page
async function AssetDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const asset = await getAsset(id);

    // Unknown ID (or another company's) → 404 page
    if (!asset) notFound();

    // Edit form lists only for users who can edit
    const user = await getCurrentUser();
    const canEdit = userCan(user, "assets.edit");
    const canSeeWorkOrders = userCan(user, "work-orders.view");
    const woCan = {
        create: userCan(user, "work-orders.create"),
        edit: userCan(user, "work-orders.edit"),
        delete: userCan(user, "work-orders.delete"),
        approve: userCan(user, "work-orders.approve"),
    };
    const canSeePpm = userCan(user, "ppm.view");
    const ppmCan = { create: userCan(user, "ppm.create"), edit: userCan(user, "ppm.edit"), delete: userCan(user, "ppm.delete") };
    const canSeeParts = userCan(user, "spare-parts.view");
    const partCan = { create: userCan(user, "spare-parts.create"), edit: userCan(user, "spare-parts.edit"), delete: userCan(user, "spare-parts.delete") };
    // Audit log of the asset only with audit-log.view (otherwise the API's 403 would break the page)
    const canSeeAudit = userCan(user, "audit-log.view");
    const [buildings, levels, units, categories, workOrders, woOptions, ppm, ppmOptions, parts, partUsage, partOptions, auditRows, files] = await Promise.all([
        canEdit ? getBuildings() : [],
        canEdit ? getLevels() : [],
        canEdit ? getUnits() : [],
        canEdit && userCan(user, "categories.view") ? getCategories("ASSET") : undefined,
        canSeeWorkOrders ? getWorkOrders({ assetId: asset.id }) : [],
        canSeeWorkOrders && (woCan.create || woCan.edit) ? getWorkOrderFormOptions() : undefined,
        canSeePpm ? getPpmPlans({ assetId: asset.id }) : undefined,
        canSeePpm && (ppmCan.create || ppmCan.edit) ? getPpmFormOptions() : undefined,
        canSeeParts ? getParts({ assetId: asset.id }) : undefined,
        canSeeParts ? getPartUsage(asset.id) : [],
        canSeeParts && (partCan.create || partCan.edit || partCan.delete) ? getPartFormOptions() : undefined,
        canSeeAudit ? getEntityHistory("asset", asset.id) : undefined,
        getAssetFiles(asset.id), // assets.view is enough; undefined = outside the user's buildings
    ]);
    // Not finished vs done (history)
    const openOrders = workOrders.filter((w) => OPEN_STATUSES.includes(w.status));
    const doneOrders = workOrders.filter((w) => w.status === "COMPLETED" || w.status === "CLOSED");

    // Warranty card text + color (state from the API)
    const warranty = asset.warrantyState;
    const warrantyValue = warranty === "none" ? "-" : warranty === "expired" ? "Expired" : `${asset.warrantyDays} days`;
    const warrantyTone = warranty === "expired" ? "danger" : warranty === "soon" ? "warning" : "success";

    return (
        <>
            <DetailHeader
                backHref="/assets"
                title={asset.name}
                subtitle={`${asset.assetCode} • ${asset.categoryName}`}
                media={<AssetThumb assetId={asset.id} mainPhotoId={asset.mainPhotoId} name={asset.name} size="lg" />}
                badges={
                    <>
                        <Badge tone={ASSET_STATUS_TONE[asset.status]} dot>
                            {ASSET_STATUS_LABEL[asset.status]}
                        </Badge>
                        <Badge tone={CRITICALITY_TONE[asset.criticality]}>{CRITICALITY_LABEL[asset.criticality]} criticality</Badge>
                    </>
                }
                // Hidden without "assets.edit"
                actions={
                    <Can permission="assets.edit">
                        <EditAssetButton asset={asset} buildings={buildings} levels={levels} units={units} categories={categories ?? categoriesFromAssets([asset])} />
                    </Can>
                }
            />

            {/* ---------- Stat cards ---------- */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={MapPin} label="Location" value={asset.unitNumber ?? asset.levelName ?? "Building"} caption={asset.buildingName} tone="indigo" />
                <StatCard
                    icon={ShieldCheck}
                    label="Warranty"
                    value={warrantyValue}
                    caption={asset.warrantyExpiry ? `Until ${formatDate(asset.warrantyExpiry)}` : "No warranty date"}
                    tone={warrantyTone}
                />
                <StatCard
                    icon={Wallet}
                    label="Purchase Cost"
                    value={asset.purchaseCost === undefined ? "-" : formatMoney(asset.purchaseCost)}
                    caption={asset.purchaseDate ? `Bought ${formatDate(asset.purchaseDate)}` : "Purchase date unknown"}
                    tone="primary"
                />
                <StatCard
                    icon={Wrench}
                    label="Open Work Orders"
                    value={canSeeWorkOrders ? openOrders.length : "-"}
                    caption={asset.status === "UNDER_MAINTENANCE" ? "Under maintenance now" : `${workOrders.length} in total`}
                    tone="purple"
                />
            </div>

            {/* ---------- Tabs ---------- */}
            <Tabs
                items={[
                    { id: "overview", label: "Overview", content: <AssetOverview asset={asset} /> },
                    {
                        id: "work-orders",
                        label: "Work Orders",
                        count: canSeeWorkOrders ? workOrders.length : undefined,
                        content: canSeeWorkOrders ? (
                            <div className="space-y-4">
                                {/* Add, preset to this asset (its building / level / unit) */}
                                {woCan.create && woOptions && asset.status !== "DISPOSED" && (
                                    <div className="flex justify-end">
                                        <AddWorkOrderButton options={woOptions} preset={{ buildingId: asset.buildingId, levelId: asset.levelId, unitId: asset.unitId, assetId: asset.id }} />
                                    </div>
                                )}
                                <WorkOrdersTable data={workOrders} can={woCan} options={woOptions} compact />
                            </div>
                        ) : (
                            <EmptyState icon={Wrench} title="No access" description="Your role can't see work orders." />
                        ),
                    },
                    {
                        id: "ppm",
                        label: "PPM",
                        count: ppm?.plans.length,
                        content: ppm ? (
                            <div className="space-y-4">
                                {/* Add, preset to this asset (its building) */}
                                {ppmCan.create && ppmOptions && asset.status !== "DISPOSED" && (
                                    <div className="flex justify-end">
                                        <AddPpmButton options={ppmOptions} today={ppm.today} preset={{ buildingId: asset.buildingId, assetId: asset.id }} />
                                    </div>
                                )}
                                <PpmTable data={ppm.plans} today={ppm.today} can={ppmCan} options={ppmOptions} compact />
                            </div>
                        ) : (
                            <EmptyState icon={CalendarRange} title="No access" description="Your role can't see PPM plans." />
                        ),
                    },
                    {
                        id: "parts",
                        label: "Parts",
                        count: parts?.parts.length,
                        content: parts ? (
                            <div className="space-y-6">
                                {/* Compatible parts (+ Add, preset to this asset) */}
                                <section className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="font-semibold text-ink">Compatible parts</h3>
                                        {partCan.create && partOptions && <AddPartButton options={partOptions} presetAssetId={asset.id} />}
                                    </div>
                                    <PartsTable data={parts.parts} options={partOptions} can={partCan} compact />
                                </section>
                                {/* Parts issued on its work orders (inside the user's work-order scope) */}
                                <section className="space-y-3">
                                    <h3 className="font-semibold text-ink">Parts used on its work orders</h3>
                                    <PartUsageTable lines={partUsage} showPart />
                                </section>
                            </div>
                        ) : (
                            <EmptyState icon={Package} title="No access" description="Your role can't see spare parts." />
                        ),
                    },
                    {
                        id: "history",
                        label: "Maintenance History",
                        count: canSeeWorkOrders ? doneOrders.length : undefined,
                        content: doneOrders.length ? (
                            <WorkOrdersTable data={doneOrders} can={{ ...woCan, edit: false, delete: false }} compact />
                        ) : (
                            <EmptyState icon={History} title="No maintenance history" description="Completed and closed work orders (PPM visits included) are listed here." />
                        ),
                    },
                    {
                        id: "audit",
                        label: "Change History",
                        count: auditRows?.length,
                        content: auditRows ? (
                            <AuditLogTable data={auditRows} compact />
                        ) : (
                            <EmptyState icon={ScrollText} title="No access" description="Your role can't see the audit log." />
                        ),
                    },
                    {
                        id: "files",
                        label: "Files",
                        count: files?.length,
                        content: files ? (
                            <AssetFiles assetId={asset.id} files={files} canEdit={canEdit} />
                        ) : (
                            <EmptyState icon={FileText} title="No access" description="This asset is outside your buildings." />
                        ),
                    },
                ]}
            />

            {/* Small footer line: when the record changed */}
            <p className="mt-6 flex items-center gap-2 text-caption text-ink-3">
                <CalendarClock className="size-3.5" />
                Added <FormattedDate value={asset.createdAt} /> • Last updated <FormattedDate value={asset.updatedAt} />
            </p>
        </>
    );
}
