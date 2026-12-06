/**
 * File: app/(company)/locations/units/[id]/page.tsx
 * URL: /locations/units/PRL-0101
 * Purpose: Unit detail page — header, 4 stat cards and tabs
 * (Overview, Residents, Assets, Work Orders, Documents, Notes).
 * Residents tab: the unit's owners / tenants / members + "Add User" preset to this unit.
 * Assets tab: equipment installed in this unit / common area (Maintenance module) — only when
 * the company has the module and the user has "assets.view".
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Boxes, FileText, NotebookPen, Ruler, UserRound, Users, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import StatCard from "@/components/ui/stat-card";
import Tabs from "@/components/ui/tabs";
import Can from "@/features/auth/components/can";
import { getCurrentUser, userCan } from "@/features/auth/data";
import EditUnitButton from "@/features/locations/components/edit-unit-button";
import UnitOverview from "@/features/locations/components/unit-overview";
import { getBuildings, getLevels, getUnitById, getUnits } from "@/features/locations/data";
import AddResidentButton from "@/features/users/components/add-resident-button";
import ResidentsTable from "@/features/users/components/residents-table";
import AssetsTable from "@/features/maintenance/components/assets-table";
import { getAssets } from "@/features/maintenance/data";
import { getResidents } from "@/features/users/data";
import { mockSession } from "@/lib/mock-session";
import { hasModule } from "@/lib/permissions";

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

  // Assets only with the Maintenance module + "assets.view"
  const user = await getCurrentUser();
  const showAssets = hasModule(mockSession, "maintenance") && userCan(user, "assets.view");

  // This unit's residents and assets + the location lists for the Add / Edit User form
  // (all buildings: Edit can move a resident to another building's unit)
  const [residents, buildings, levels, units, assets] = await Promise.all([
    getResidents({ unitId: unit.id }),
    getBuildings(),
    getLevels(),
    getUnits(),
    showAssets ? getAssets({ unitId: unit.id }) : [],
  ]);
  const activeResidents = residents.filter((r) => r.status === "active").length;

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
        // Replaces the header's placeholder Edit button; hidden without "units.edit"
        actions={
          <Can permission="units.edit">
            <EditUnitButton unit={unit} />
          </Can>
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
        <StatCard icon={Users} label="Active Users" value={activeResidents} caption={`${residents.length} owners, tenants & members`} tone="primary" />
        <StatCard icon={Wrench} label="Open Work Orders" value={0} caption="Maintenance requests" tone="purple" />
      </div>

      {/* ---------- Tabs ---------- */}
      <Tabs
        items={[
          { id: "overview", label: "Overview", content: <UnitOverview unit={unit} /> },
          {
            id: "residents",
            label: "Residents",
            count: residents.length,
            content:
              // Common areas can't have residents
              unit.category === "area" ? (
                <EmptyState icon={Users} title="Common area" description="Residents can only be added to units, not common areas." />
              ) : (
                <div className="space-y-4">
                  {/* Add User, preset to this unit (hidden without "residents.create") */}
                  <div className="flex justify-end">
                    <Can permission="residents.create">
                      <AddResidentButton
                        buildings={buildings}
                        levels={levels}
                        units={units}
                        presetUnit={{ buildingId: unit.buildingId, levelId: unit.levelId, unitId: unit.id }}
                      />
                    </Can>
                  </div>
                  <ResidentsTable data={residents} buildings={buildings} levels={levels} units={units} compact />
                </div>
              ),
          },
          // Read-only list (View link); add / edit from the Asset Register
          ...(showAssets
            ? [
                {
                  id: "assets",
                  label: "Assets",
                  count: assets.length,
                  content: assets.length ? (
                    <AssetsTable data={assets} compact />
                  ) : (
                    <EmptyState icon={Boxes} title="No assets yet" description="Equipment installed here (AC, pumps…) will appear here. Add it from the Asset Register." />
                  ),
                },
              ]
            : []),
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
