/**
 * File: features/locations/components/unit-overview.tsx
 * Purpose: "Overview" tab of the unit detail page — unit visual (photo + floor plan)
 * on the left, general and unit-type information on the right.
 */
import Link from "next/link";
import { Camera, FileText, ImageIcon, Info } from "lucide-react";
import Badge from "@/components/ui/badge";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { UNIT_TYPE_TONE } from "../tones";
import type { Unit } from "../types";

// Dashed placeholder box for photo / floor plan (upload comes with the edit form)
function UploadPlaceholder({ icon: Icon, text }: { icon: typeof Camera; text: string }) {
  return (
    <div className="flex h-44 flex-col items-center justify-center rounded-control border border-dashed border-border-strong bg-bg text-ink-3">
      <Icon className="mb-2 size-7" />
      <p className="text-small">{text}</p>
    </div>
  );
}

export default function UnitOverview({ unit: u }: { unit: Unit }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* ---------- Visual ---------- */}
      <SectionCard icon={ImageIcon} title="Unit Visual" description="Photos and floor plan">
        <p className="mb-2 text-small font-medium text-ink-2">Unit Photo</p>
        <UploadPlaceholder icon={Camera} text="No photos available" />
        <p className="mb-2 mt-5 text-small font-medium text-ink-2">Floor Plan</p>
        <UploadPlaceholder icon={FileText} text="No floor plan uploaded" />
      </SectionCard>

      {/* ---------- Information ---------- */}
      <SectionCard icon={Info} title="Unit Information" description="General details and unit type data">
        <h3 className="mb-4 text-small font-semibold uppercase tracking-wide text-ink-3">General Information</h3>
        <InfoGrid>
          <InfoItem label="Unit No." value={<span className="font-mono">{u.code ?? u.id}</span>} />
          <InfoItem label="Unit Name" value={u.name} />
          <InfoItem
            label="Building"
            value={
              <Link href={`/locations/buildings/${u.buildingId}`} className="text-primary-600 hover:underline">
                {u.buildingName}
              </Link>
            }
          />
          <InfoItem label="Level" value={u.levelName} />
          <InfoItem label="Category" value={u.category === "unit" ? "Unit" : "Common Area"} />
          <InfoItem label="Leasable" value={u.leasable ? "Yes" : "No"} />
        </InfoGrid>

        <div className="my-5 border-t border-border" />

        <h3 className="mb-4 text-small font-semibold uppercase tracking-wide text-ink-3">Unit Type Information</h3>
        <InfoGrid>
          <InfoItem label="Unit Type" value={<Badge tone={UNIT_TYPE_TONE[u.type]}>{u.type}</Badge>} />
          <InfoItem label="Area Size" value={`${u.areaSqm} m²`} />
          <InfoItem
            label="Occupancy"
            value={u.occupancy === "occupied" ? <Badge tone="primary">Occupied</Badge> : <Badge tone="warning">Vacant</Badge>}
          />
          <InfoItem label="Status" value={u.status === "active" ? "Active" : "Inactive"} />
        </InfoGrid>
      </SectionCard>
    </div>
  );
}
