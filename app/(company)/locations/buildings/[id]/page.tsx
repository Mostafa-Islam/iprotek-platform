/**
 * File: app/(company)/locations/buildings/[id]/page.tsx
 * URL: /locations/buildings/BLD-002
 * Purpose: Building detail page — header, 4 stat cards and tabs
 * (Building View, Profile, Levels, Units, Assets, Work Orders, Notes).
 * Assets tab: this building's assets (Maintenance module) — only when the company has the
 * module and the user has "assets.view" (otherwise the API's 403 would break the whole page).
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Boxes, Building2, DoorOpen, Layers, NotebookPen, PieChart, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import StatCard from "@/components/ui/stat-card";
import Tabs from "@/components/ui/tabs";
import Can from "@/features/auth/components/can";
import { getCurrentUser, userCan } from "@/features/auth/data";
import BuildingProfile from "@/features/locations/components/building-profile";
import BuildingView from "@/features/locations/components/building-view";
import EditBuildingButton from "@/features/locations/components/edit-building-button";
import LevelsTable from "@/features/locations/components/levels-table";
import UnitsTable from "@/features/locations/components/units-table";
import { getBuildingById, getBuildingOptions, getLevels, getUnits } from "@/features/locations/data";
import AssetsTable from "@/features/maintenance/components/assets-table";
import { getAssets } from "@/features/maintenance/data";
import { mockSession } from "@/lib/mock-session";
import { hasModule } from "@/lib/permissions";

// Page shell: the URL "id" is read inside <Suspense> (required by Next.js Cache Components)
export default function BuildingDetailPage({ params }: PageProps<"/locations/buildings/[id]">) {
  return (
    <Suspense fallback={<p className="text-ink-3">Loading building…</p>}>
      <BuildingDetail params={params} />
    </Suspense>
  );
}

// Loads the building and renders the page
async function BuildingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const building = await getBuildingById(id);

  // Unknown ID → 404 page
  if (!building) notFound();

  // Assets only with the Maintenance module + "assets.view"
  const user = await getCurrentUser();
  const showAssets = hasModule(mockSession, "maintenance") && userCan(user, "assets.view");

  // Load this building's levels, units, assets and the building list (for table filters)
  const [levels, units, buildingOptions, assets] = await Promise.all([
    getLevels(building.id),
    getUnits(building.id),
    getBuildingOptions(),
    showAssets ? getAssets({ buildingId: building.id }) : [],
  ]);

  const occupancy = building.units ? Math.round((building.occupiedUnits / building.units) * 100) : 0;
  const areas = units.filter((u) => u.category === "area").length;

  return (
    <>
      <DetailHeader
        backHref="/locations/buildings"
        title={building.name}
        subtitle={`${building.code} • ${building.address}`}
        badges={
          building.status === "active" ? (
            <Badge tone="success" dot>Active</Badge>
          ) : (
            <Badge tone="neutral" dot>Inactive</Badge>
          )
        }
        // Replaces the header's placeholder Edit button; hidden without "buildings.edit"
        // (already inside the page's <Suspense>, so Can can read the user here)
        actions={
          <Can permission="buildings.edit">
            <EditBuildingButton building={building} />
          </Can>
        }
      />

      {/* ---------- Stat cards ---------- */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Layers} label="Total Levels" value={building.levels} caption="Floors in this building" tone="indigo" />
        <StatCard icon={DoorOpen} label="Total Units" value={building.units} caption={`${building.units - building.occupiedUnits} available`} tone="primary" />
        <StatCard icon={PieChart} label="Occupancy Rate" value={`${occupancy}%`} caption={`${building.occupiedUnits} occupied`} tone={occupancy >= 85 ? "success" : "warning"} />
        <StatCard icon={Building2} label="Common Areas" value={areas} caption="Lobby, gym, parking…" tone="teal" />
      </div>

      {/* ---------- Tabs ---------- */}
      <Tabs
        items={[
          { id: "view", label: "Building View", content: <BuildingView levels={levels} units={units} /> },
          { id: "profile", label: "Profile", content: <BuildingProfile building={building} units={units} /> },
          { id: "levels", label: "Levels", count: levels.length, content: <LevelsTable data={levels} buildingOptions={buildingOptions} /> },
          { id: "units", label: "Units", count: units.length, content: <UnitsTable data={units} buildingOptions={buildingOptions} /> },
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
                    <EmptyState icon={Boxes} title="No assets yet" description="Assets registered in this building will appear here. Add them from the Asset Register." />
                  ),
                },
              ]
            : []),
          {
            id: "work-orders",
            label: "Work Orders",
            content: <EmptyState icon={Wrench} title="No work orders yet" description="Work orders for this building will appear here (Maintenance module)." />,
          },
          {
            id: "notes",
            label: "Notes",
            content: <EmptyState icon={NotebookPen} title="No notes" description="Add internal notes about this building." />,
          },
        ]}
      />
    </>
  );
}
