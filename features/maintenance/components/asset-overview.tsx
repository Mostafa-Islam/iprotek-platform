/**
 * File: features/maintenance/components/asset-overview.tsx
 * Purpose: "Overview" tab of the asset page — asset details, location (links to the
 *          building / unit pages), purchase & warranty, notes.
 */
import Link from "next/link";
import { Boxes, CalendarClock, MapPin, NotebookPen } from "lucide-react";
import Badge from "@/components/ui/badge";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { formatDate, formatMoney } from "@/lib/format";
import { ASSET_STATUS_LABEL, ASSET_STATUS_TONE, CRITICALITY_LABEL, CRITICALITY_TONE } from "../tones";
import type { Asset } from "../types";
import WarrantyBadge from "./warranty-badge";

// "2026-03-01" → "1 Mar 2026"; empty → "-"
const date = (d?: string) => (d ? formatDate(d) : undefined);

export default function AssetOverview({ asset }: { asset: Asset }) {
    return (
        <div className="grid gap-6 lg:grid-cols-2">
            {/* ---------- Asset details ---------- */}
            <SectionCard icon={Boxes} title="Asset Details" description="What it is">
                <InfoGrid>
                    <InfoItem label="Asset Code" value={<span className="font-mono">{asset.assetCode}</span>} />
                    <InfoItem label="Category" value={<Badge tone={asset.categoryColor}>{asset.categoryName}</Badge>} />
                    <InfoItem label="Brand" value={asset.brand} />
                    <InfoItem label="Model" value={asset.model} />
                    <InfoItem label="Serial No." value={asset.serialNumber && <span className="font-mono">{asset.serialNumber}</span>} />
                    <InfoItem label="Supplier" value={asset.supplier} />
                    <InfoItem
                        label="Status"
                        value={
                            <Badge tone={ASSET_STATUS_TONE[asset.status]} dot>
                                {ASSET_STATUS_LABEL[asset.status]}
                            </Badge>
                        }
                    />
                    <InfoItem label="Criticality" value={<Badge tone={CRITICALITY_TONE[asset.criticality]}>{CRITICALITY_LABEL[asset.criticality]}</Badge>} />
                </InfoGrid>
            </SectionCard>

            {/* ---------- Location ---------- */}
            <SectionCard icon={MapPin} title="Location" description="Where it is installed">
                <InfoGrid>
                    <InfoItem
                        label="Building"
                        value={
                            <Link href={`/locations/buildings/${asset.buildingId}`} className="text-primary-600 hover:underline">
                                {asset.buildingName}
                            </Link>
                        }
                    />
                    <InfoItem label="Level" value={asset.levelName ?? "Whole building"} />
                    <InfoItem
                        label="Unit / Area"
                        value={
                            asset.unitId ? (
                                <Link href={`/locations/units/${asset.unitId}`} className="font-mono text-primary-600 hover:underline">
                                    {asset.unitNumber}
                                </Link>
                            ) : (
                                "Whole level"
                            )
                        }
                    />
                </InfoGrid>
            </SectionCard>

            {/* ---------- Purchase & warranty ---------- */}
            <SectionCard icon={CalendarClock} title="Purchase & Warranty" description="Cost in QAR">
                <InfoGrid>
                    <InfoItem label="Purchase Date" value={date(asset.purchaseDate)} />
                    <InfoItem label="Purchase Cost" value={asset.purchaseCost === undefined ? undefined : formatMoney(asset.purchaseCost)} />
                    <InfoItem label="Install Date" value={date(asset.installDate)} />
                    <InfoItem label="Warranty" value={asset.warrantyExpiry ? <WarrantyBadge expiry={asset.warrantyExpiry} days={asset.warrantyDays} state={asset.warrantyState} /> : undefined} />
                </InfoGrid>
            </SectionCard>

            {/* ---------- Notes ---------- */}
            <SectionCard icon={NotebookPen} title="Notes" description="Internal notes for the team">
                <p className="whitespace-pre-line text-ink-2">{asset.notes || "No notes."}</p>
            </SectionCard>
        </div>
    );
}
