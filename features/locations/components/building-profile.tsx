/**
 * File: features/locations/components/building-profile.tsx
 * Purpose: "Profile" tab of the building detail page — building information
 * (photo + details) and an occupancy summary.
 */
import { Building2, ImageIcon, PieChart } from "lucide-react";
import Badge from "@/components/ui/badge";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { BUILDING_TYPE_TONE } from "../tones";
import type { Building, Unit } from "../types";

type BuildingProfileProps = {
  building: Building;
  units: Unit[]; // this building's units + common areas
};

export default function BuildingProfile({ building: b, units }: BuildingProfileProps) {
  // Numbers for the occupancy summary
  const realUnits = units.filter((u) => u.category === "unit");
  const occupied = realUnits.filter((u) => u.occupancy === "occupied").length;
  const vacant = realUnits.length - occupied;
  const areas = units.length - realUnits.length;
  const totalArea = realUnits.reduce((sum, u) => sum + u.areaSqm, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* ---------- Building information ---------- */}
      <SectionCard icon={Building2} title="Building Information" description="General details of the building">
        {/* Photo placeholder (upload comes with the edit form) */}
        <div className="mb-5 flex h-48 flex-col items-center justify-center rounded-control border border-dashed border-border-strong bg-bg text-ink-3">
          <ImageIcon className="mb-2 size-8" />
          <p className="text-small">No photo uploaded</p>
        </div>

        <InfoGrid>
          <InfoItem label="Building ID" value={<span className="font-mono">{b.id}</span>} />
          <InfoItem label="Code" value={b.code} />
          <InfoItem label="Name" value={b.name} />
          <InfoItem label="Type" value={<Badge tone={BUILDING_TYPE_TONE[b.type]}>{b.type}</Badge>} />
          <InfoItem label="Address" value={b.address} />
          <InfoItem label="Levels" value={b.levels} />
          <InfoItem
            label="Tags"
            value={
              b.tags.length ? (
                <div className="flex flex-wrap gap-1">
                  {b.tags.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </div>
              ) : undefined
            }
          />
        </InfoGrid>
      </SectionCard>

      {/* ---------- Occupancy summary ---------- */}
      <SectionCard icon={PieChart} title="Occupancy Summary" description="Units and common areas in this building">
        <InfoGrid>
          <InfoItem label="Total Units" value={realUnits.length} />
          <InfoItem label="Occupied" value={<span className="text-success-ink">{occupied}</span>} />
          <InfoItem label="Vacant" value={<span className="text-warning-ink">{vacant}</span>} />
          <InfoItem label="Common Areas" value={areas} />
          <InfoItem label="Total Unit Area" value={`${totalArea.toLocaleString()} m²`} />
          <InfoItem label="Leasable Units" value={realUnits.filter((u) => u.leasable).length} />
        </InfoGrid>
      </SectionCard>
    </div>
  );
}
