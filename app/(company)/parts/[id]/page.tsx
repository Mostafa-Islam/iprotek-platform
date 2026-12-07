/**
 * File: app/(company)/parts/[id]/page.tsx
 * URL: /parts/<part id>
 * Purpose: Part detail — header (code, category, stock badge, Receive / Adjust / Transfer + ⋯ menu with
 *          spare-parts.edit), 4 stat cards (on hand, reorder level, unit cost, stock value), stock per store,
 *          details + compatible assets, the work orders it was issued to (inside the user's scope) and the
 *          full movement history.
 */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Boxes, Info, Package, Wallet, Warehouse, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import StatCard from "@/components/ui/stat-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import MovementHistory from "@/features/maintenance/parts/components/movement-history";
import PartRowActions from "@/features/maintenance/parts/components/part-row-actions";
import PartUsageTable from "@/features/maintenance/parts/components/part-usage-table";
import StockButtons from "@/features/maintenance/parts/components/stock-buttons";
import { getPart, getPartFormOptions } from "@/features/maintenance/parts/data";
import { formatQuantity, STOCK_STATUS_LABEL, STOCK_STATUS_TONE, UNIT_LABEL } from "@/features/maintenance/parts/tones";
import { formatMoney } from "@/lib/format";

// Page shell: the URL "id" is read inside <Suspense> (Cache Components)
export default function PartDetailPage({ params }: PageProps<"/parts/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading part…</p>}>
            <PartDetail params={params} />
        </Suspense>
    );
}

async function PartDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [part, user] = await Promise.all([getPart(id), getCurrentUser()]);
    if (!part) notFound();

    const can = { create: userCan(user, "spare-parts.create"), edit: userCan(user, "spare-parts.edit"), delete: userCan(user, "spare-parts.delete") };
    const options = can.edit || can.delete ? await getPartFormOptions() : undefined;

    return (
        <>
            <DetailHeader
                backHref="/parts"
                title={part.name}
                subtitle={`${part.partCode} • ${part.categoryName}${part.partNumber ? ` • ${part.partNumber}` : ""}`}
                badges={
                    <>
                        <Badge tone={STOCK_STATUS_TONE[part.stockStatus]} dot>
                            {STOCK_STATUS_LABEL[part.stockStatus]}
                        </Badge>
                        {part.status === "INACTIVE" && <Badge tone="neutral">Inactive</Badge>}
                    </>
                }
                actions={
                    options && (
                        <div className="flex flex-wrap items-center gap-2">
                            {can.edit && part.status === "ACTIVE" && <StockButtons part={part} options={options} />}
                            <PartRowActions part={part} options={options} can={can} stock={part.status !== "ACTIVE"} />
                        </div>
                    )
                }
            />

            {/* ---------- Stat cards ---------- */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={Package} label="On hand" value={formatQuantity(part.onHand, part.unit)} caption={`In ${part.stock.filter((s) => s.quantity > 0).length} store(s)`} tone="primary" />
                <StatCard icon={AlertTriangle} label="Reorder level" value={formatQuantity(part.minQuantity, part.unit)} caption={STOCK_STATUS_LABEL[part.stockStatus]} tone={part.stockStatus === "IN_STOCK" ? "success" : part.stockStatus === "LOW" ? "warning" : "danger"} />
                <StatCard icon={Wallet} label="Unit cost" value={formatMoney(part.unitCost)} caption="Latest receipt price" tone="indigo" />
                <StatCard icon={Boxes} label="Stock value" value={formatMoney(part.stockValue)} caption="On hand × unit cost" tone="teal" />
            </div>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
                <div className="space-y-6">
                    {/* ---------- Stock per store ---------- */}
                    <SectionCard icon={Warehouse} title="Stock per Store">
                        {part.stock.length === 0 ? (
                            <p className="text-ink-3">Never stocked yet.</p>
                        ) : (
                            <ul className="divide-y divide-border">
                                {part.stock.map((s) => (
                                    <li key={s.storeId} className="flex items-center justify-between py-2">
                                        <span className="font-medium text-ink">
                                            {s.storeName}
                                            {s.storeStatus === "INACTIVE" && <span className="ms-2 text-caption font-normal text-ink-3">(inactive)</span>}
                                        </span>
                                        <span className="font-semibold tabular-nums text-ink">{formatQuantity(s.quantity, part.unit)}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>

                    {/* ---------- Work orders it was issued to ---------- */}
                    <section className="space-y-3">
                        <h2 className="flex items-center gap-2 font-semibold text-ink">
                            <Wrench className="size-4 text-primary-600" />
                            Used on Work Orders ({part.workOrderLines.length})
                        </h2>
                        <PartUsageTable lines={part.workOrderLines} />
                    </section>

                    <MovementHistory movements={part.movements} unit={part.unit} />
                </div>

                <div className="space-y-6">
                    {/* ---------- Details ---------- */}
                    <SectionCard icon={Info} title="Details">
                        {part.notes && <p className="mb-5 whitespace-pre-line text-ink-2">{part.notes}</p>}
                        <InfoGrid>
                            <InfoItem label="Category" value={<Badge tone={part.categoryColor}>{part.categoryName}</Badge>} />
                            <InfoItem label="Brand" value={part.brand} />
                            <InfoItem label="Manufacturer No." value={part.partNumber && <span className="font-mono">{part.partNumber}</span>} />
                            <InfoItem label="Unit" value={UNIT_LABEL[part.unit]} />
                            <InfoItem label="Default Vendor" value={part.defaultVendor && `${part.defaultVendor.name}${part.defaultVendor.status === "INACTIVE" ? " (inactive)" : ""}`} />
                        </InfoGrid>
                    </SectionCard>

                    {/* ---------- Compatible assets ---------- */}
                    <SectionCard icon={Boxes} title={`Compatible Assets (${part.compatibleAssets.length})`}>
                        {part.compatibleAssets.length === 0 ? (
                            <p className="text-ink-3">Not linked to any asset.</p>
                        ) : (
                            <ul className="space-y-1">
                                {part.compatibleAssets.map((a) => (
                                    <li key={a.id}>
                                        <Link href={`/assets/${a.id}`} className="text-primary-600 hover:underline">
                                            <span className="font-mono">{a.assetCode}</span> — {a.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>
                </div>
            </div>
        </>
    );
}
