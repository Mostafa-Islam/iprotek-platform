/**
 * File: app/(company)/assets/[id]/page.tsx
 * URL: /assets/<asset id>
 * Purpose: Asset detail page — header (code, category, status, criticality, Edit), 4 stat cards
 *          and tabs: Overview, Work Orders (Step 21), Maintenance History, Documents.
 */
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
    const [buildings, levels, units, categories] = await Promise.all([
        canEdit ? getBuildings() : [],
        canEdit ? getLevels() : [],
        canEdit ? getUnits() : [],
        canEdit && userCan(user, "categories.view") ? getCategories("ASSET") : undefined,
    ]);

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
                <StatCard icon={Wrench} label="Open Work Orders" value={0} caption="Work orders come in Step 21" tone="purple" />
            </div>

            {/* ---------- Tabs ---------- */}
            <Tabs
                items={[
                    { id: "overview", label: "Overview", content: <AssetOverview asset={asset} /> },
                    {
                        id: "work-orders",
                        label: "Work Orders",
                        content: <EmptyState icon={Wrench} title="No work orders yet" description="Work orders for this asset are coming in Step 21." />,
                    },
                    {
                        id: "history",
                        label: "Maintenance History",
                        content: <EmptyState icon={History} title="No maintenance history" description="Completed work orders and PPM visits will be listed here." />,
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
                Added {formatDate(asset.createdAt)} • Last updated {formatDate(asset.updatedAt)}
            </p>
        </>
    );
}
