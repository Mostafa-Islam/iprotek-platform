/**
 * File: app/(company)/locations/buildings/[id]/page.tsx
 * URL: /locations/buildings/<building id>  (?tab=history&hfrom=&hto=&htype=&hstatus= → the History tab and its filters)
 * Purpose: Building detail page — header, 4 stat cards and tabs
 * (Building View, Profile, Levels, Units, Assets, Work Orders, History, Notes).
 * Assets tab: this building's assets (Maintenance module) — only when the company has the
 * module and the user has "assets.view" (otherwise the API's 403 would break the whole page).
 * Work Orders tab: this building's work orders (module + "work-orders.view", scope applied by the API) + "View all".
 * History tab (core, Step 31): loaded only when opened (?tab=history); each event shows its unit.
 */
import { Suspense } from "react";
import Link from "next/link";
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
import HistoryPanel from "@/features/history/components/history-panel";
import HistorySkeleton from "@/features/history/components/history-skeleton";
import HistoryTabLoader from "@/features/history/components/history-tab-loader";
import { readHistoryFilters } from "@/features/history/params";
import WorkOrdersTable from "@/features/maintenance/work-orders/components/work-orders-table";
import { getWorkOrders } from "@/features/maintenance/work-orders/data";
import { hasModule } from "@/lib/permissions";

// Page shell: the URL "id" and the query are read inside <Suspense> (required by Next.js Cache Components)
export default function BuildingDetailPage({ params, searchParams }: PageProps<"/locations/buildings/[id]">) {
  return (
    <Suspense fallback={<p className="text-ink-3">Loading building…</p>}>
      <BuildingDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

// Read-only work-order table (edit from the Work Orders page)
const READ_ONLY = { create: false, edit: false, delete: false, approve: false };

// Loads the building and renders the page
async function BuildingDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const building = await getBuildingById(id);

  // Unknown ID → 404 page
  if (!building) notFound();

  // Assets / work orders only with the Maintenance module + their view permission
  const user = await getCurrentUser();
  const showAssets = hasModule(user, "maintenance") && userCan(user, "assets.view");
  const showWorkOrders = hasModule(user, "maintenance") && userCan(user, "work-orders.view");
  const historyOpen = query.tab === "history";

  // Load this building's levels, units, assets and the building list (for table filters)
  const [levels, units, buildingOptions, assets, workOrders] = await Promise.all([
    getLevels(building.id),
    getUnits(building.id),
    getBuildingOptions(),
    showAssets ? getAssets({ buildingId: building.id }) : [],
    showWorkOrders ? getWorkOrders({ buildingId: building.id }) : [],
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
        defaultId={historyOpen ? "history" : undefined}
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
          // This building's work orders (read-only; the API applies the data scope) + "View all" on the Work Orders page
          ...(showWorkOrders
            ? [
                {
                  id: "work-orders",
                  label: "Work Orders",
                  count: workOrders.length,
                  content: workOrders.length ? (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <Link href={`/work-orders?buildingId=${building.id}`} className="text-small font-medium text-primary-600 hover:underline">
                          View all on the Work Orders page
                        </Link>
                      </div>
                      <WorkOrdersTable data={workOrders} can={READ_ONLY} compact />
                    </div>
                  ) : (
                    <EmptyState icon={Wrench} title="No work orders yet" description="Work orders for this building will appear here." />
                  ),
                },
              ]
            : []),
          // Everything that happened in the building — loaded only when the tab is opened
          {
            id: "history",
            label: "History",
            content: historyOpen ? (
              <Suspense fallback={<HistorySkeleton />}>
                <HistoryPanel kind="buildings" id={building.id} filters={readHistoryFilters(query)} canExport={userCan(user, "reports.export")} />
              </Suspense>
            ) : (
              <HistoryTabLoader />
            ),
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
