/**
 * File: app/(company)/assets/[id]/page.tsx
 * URL: /assets/<asset id>
 * Purpose: Asset detail page — header (code, category, status, criticality, Edit), 4 stat cards
 *          and tabs: Overview, Work Orders (open ones + "Add Work Order" preset to this asset),
 *          Maintenance History (completed / closed work orders), Documents.
 *          Work orders load only with "work-orders.view" (the API scopes them).
 */
import FormattedDate from "@/components/ui/formatted-date";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarClock, FileText, History, MapPin, ShieldCheck, Wallet, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import StatCard from "@/components/ui/stat-card";
import Tabs from "@/components/ui/tabs";
import Can from "@/features/auth/components/can";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getBuildings, getLevels, getUnits } from "@/features/locations/data";
import AssetOverview from "@/features/maintenance/components/asset-overview";
import EditAssetButton from "@/features/maintenance/components/edit-asset-button";
import { categoriesFromAssets, getAsset, getCategories } from "@/features/maintenance/data";
import { ASSET_STATUS_LABEL, ASSET_STATUS_TONE, CRITICALITY_LABEL, CRITICALITY_TONE, warrantyState } from "@/features/maintenance/tones";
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
    const [buildings, levels, units, categories, workOrders, woOptions] = await Promise.all([
        canEdit ? getBuildings() : [],
        canEdit ? getLevels() : [],
        canEdit ? getUnits() : [],
        canEdit && userCan(user, "categories.view") ? getCategories("ASSET") : undefined,
        canSeeWorkOrders ? getWorkOrders({ assetId: asset.id }) : [],
        canSeeWorkOrders && (woCan.create || woCan.edit) ? getWorkOrderFormOptions() : undefined,
    ]);
    // Not finished vs done (history)
    const openOrders = workOrders.filter((w) => OPEN_STATUSES.includes(w.status));
    const doneOrders = workOrders.filter((w) => w.status === "COMPLETED" || w.status === "CLOSED");

    // Warranty card text + color
    const warranty = warrantyState(asset.warrantyDays);
    const warrantyValue = warranty === "none" ? "-" : warranty === "expired" ? "Expired" : `${asset.warrantyDays} days`;
    const warrantyTone = warranty === "expired" ? "danger" : warranty === "soon" ? "warning" : "success";

    return (
        <>
            <DetailHeader
                backHref="/assets"
                title={asset.name}
                subtitle={`${asset.assetCode} • ${asset.categoryName}`}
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
                        id: "history",
                        label: "Maintenance History",
                        count: canSeeWorkOrders ? doneOrders.length : undefined,
                        content: doneOrders.length ? (
                            <WorkOrdersTable data={doneOrders} can={{ ...woCan, edit: false, delete: false }} compact />
                        ) : (
                            <EmptyState icon={History} title="No maintenance history" description="Completed and closed work orders (and PPM visits later) are listed here." />
                        ),
                    },
                    {
                        id: "documents",
                        label: "Documents",
                        content: <EmptyState icon={FileText} title="No documents" description="Manuals, warranty cards and photos will be uploaded here later." />,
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
