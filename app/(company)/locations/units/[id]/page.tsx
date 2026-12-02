/**
 * File: app/(company)/locations/units/[id]/page.tsx
 * URL: /locations/units/PRL-0101
 * Purpose: Unit detail page — header, 4 stat cards and tabs
 * (Overview, Occupancy, Assets, Work Orders, Documents, Notes).
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Boxes, FileText, NotebookPen, Ruler, UserRound, Users, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import StatCard from "@/components/ui/stat-card";
import Tabs from "@/components/ui/tabs";
import UnitOverview from "@/features/locations/components/unit-overview";
import { getUnitById } from "@/features/locations/data";

// Page shell: the URL "id" is read inside <Suspense> (required by Next.js Cache Components)
export default function UnitDetailPage({ params }: PageProps<"/locations/units/[id]">) {
  return (
    <Suspense fallback={<p className="text-ink-3">Loading unit…</p>}>
      <UnitDetail params={params} />
    </Suspense>
  );
}

// Loads the unit and renders the page
async function UnitDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const unit = await getUnitById(id);

  // Unknown ID → 404 page
  if (!unit) notFound();

  return (
    <>
      <DetailHeader
        backHref="/locations/units"
        title={`${unit.name}, ${unit.levelName}`}
        subtitle={unit.buildingName}
        badges={
          <>
            {unit.occupancy === "occupied" ? <Badge tone="primary">Occupied</Badge> : <Badge tone="warning">Vacant</Badge>}
            {unit.status === "active" ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral" dot>Inactive</Badge>}
          </>
        }
      />

      {/* ---------- Stat cards (users & work orders filled by later modules) ---------- */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Ruler} label="Area Size" value={`${unit.areaSqm} m²`} caption={unit.type} tone="indigo" />
        <StatCard
          icon={UserRound}
          label="Occupancy"
          value={unit.occupancy === "occupied" ? "Occupied" : "Vacant"}
          caption={unit.leasable ? "Leasable" : "Not leasable"}
          tone={unit.occupancy === "occupied" ? "success" : "warning"}
        />
        <StatCard icon={Users} label="Active Users" value={0} caption="Tenants & residents" tone="primary" />
        <StatCard icon={Wrench} label="Open Work Orders" value={0} caption="Maintenance requests" tone="purple" />
      </div>

      {/* ---------- Tabs ---------- */}
      <Tabs
        items={[
          { id: "overview", label: "Overview", content: <UnitOverview unit={unit} /> },
          {
            id: "occupancy",
            label: "Occupancy",
            content: <EmptyState icon={Users} title="No occupants" description="Tenants, owners and residents of this unit will appear here (Tenant module)." />,
          },
          {
            id: "assets",
            label: "Assets",
            content: <EmptyState icon={Boxes} title="No assets yet" description="Assets installed in this unit will appear here (Asset module)." />,
          },
          {
            id: "work-orders",
            label: "Work Orders",
            content: <EmptyState icon={Wrench} title="No work orders yet" description="Maintenance history of this unit will appear here." />,
          },
          {
            id: "documents",
            label: "Documents",
            content: <EmptyState icon={FileText} title="No documents" description="Upload contracts, handover reports and other files." />,
          },
          {
            id: "notes",
            label: "Notes",
            content: <EmptyState icon={NotebookPen} title="No notes" description="Add internal notes about this unit." />,
          },
        ]}
      />
    </>
  );
}
