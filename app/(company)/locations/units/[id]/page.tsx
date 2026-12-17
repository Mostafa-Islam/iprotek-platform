/**
 * File: app/(company)/locations/units/[id]/page.tsx
 * URL: /locations/units/<unit id>  (?tab=history&hfrom=&hto=&htype=&hstatus= → the History tab and its filters)
 * Purpose: Unit detail page — header, 4 stat cards and tabs
 * (Overview, Residents, Assets, Work Orders, History, Documents, Notes).
 * Residents tab: the unit's owners / tenants / members + "Add User" preset to this unit.
 * Assets tab: equipment installed in this unit / common area (Maintenance module) — only when
 * the company has the module and the user has "assets.view".
 * Work Orders tab: this unit's work orders (module + "work-orders.view", scope applied by the API) + "View all".
 * History tab (core, Step 31): loaded only when opened (?tab=history) — the API merges residents, record changes
 * and the module's events, each with its own permission and scope.
 */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Boxes, FileText, NotebookPen, Ruler, TriangleAlert, UserRound, Users, Wrench } from "lucide-react";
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
import { getInspections } from "@/features/services/data";
import { getResidents } from "@/features/users/data";
import HistoryPanel from "@/features/history/components/history-panel";
import HistorySkeleton from "@/features/history/components/history-skeleton";
import HistoryTabLoader from "@/features/history/components/history-tab-loader";
import { readHistoryFilters } from "@/features/history/params";
import WorkOrdersTable from "@/features/maintenance/work-orders/components/work-orders-table";
import { getWorkOrders } from "@/features/maintenance/work-orders/data";
import { OPEN_STATUSES } from "@/features/maintenance/work-orders/status";
import { hasModule } from "@/lib/permissions";

// Page shell: the URL "id" and the query are read inside <Suspense> (required by Next.js Cache Components)
export default function UnitDetailPage({ params, searchParams }: PageProps<"/locations/units/[id]">) {
  return (
    <Suspense fallback={<p className="text-ink-3">Loading unit…</p>}>
      <UnitDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

// Read-only work-order table (edit from the Work Orders page)
const READ_ONLY = { create: false, edit: false, delete: false, approve: false };

// Loads the unit and renders the page
async function UnitDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const unit = await getUnitById(id);

  // Unknown ID → 404 page
  if (!unit) notFound();

  // Assets / work orders only with the Maintenance module + their view permission
  const user = await getCurrentUser();
  const showAssets = hasModule(user, "maintenance") && userCan(user, "assets.view");
  const showWorkOrders = hasModule(user, "maintenance") && userCan(user, "work-orders.view");
  const historyOpen = query.tab === "history";

  // This unit's residents and assets + the location lists for the Add / Edit User form
  // (all buildings: Edit can move a resident to another building's unit)
  // Resident Services (Step 43): a move-out form nobody closed yet → a warning
  const showForms = hasModule(user, "services") && userCan(user, "inspections.view");
  const [residents, buildings, levels, units, assets, workOrders, openMoveOuts] = await Promise.all([
    getResidents({ unitId: unit.id }),
    getBuildings(),
    getLevels(),
    getUnits(),
    showAssets ? getAssets({ unitId: unit.id }) : [],
    showWorkOrders ? getWorkOrders({ unitId: unit.id }) : [],
    showForms ? getInspections({ unitId: unit.id, kind: "MOVE_OUT", status: "OPEN" }).then((l) => l.rows) : [],
  ]);
  const activeResidents = residents.filter((r) => r.status === "active").length;
  const openWorkOrders = workOrders.filter((w) => OPEN_STATUSES.includes(w.status)).length;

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

      {/* ---------- Open move-out form ---------- */}
      {openMoveOuts.map((f) => (
        <p key={f.id} role="alert" className="mb-4 flex flex-wrap items-center gap-2 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small font-medium text-warning-ink">
          <TriangleAlert className="size-4" /> The move-out form of {f.residentName} isn&apos;t closed yet.
          <Link href={`/inspections/${f.id}`} className="underline">
            Open {f.code}
          </Link>
        </p>
      ))}

      {/* ---------- Stat cards ---------- */}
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
        <StatCard
          icon={Wrench}
          label="Open Work Orders"
          value={showWorkOrders ? openWorkOrders : "—"}
          caption={showWorkOrders ? `${workOrders.length} work order(s) in total` : "Asset & Maintenance"}
          tone="purple"
        />
      </div>

      {/* ---------- Tabs ---------- */}
      <Tabs
        defaultId={historyOpen ? "history" : undefined}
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
          // This unit's work orders (read-only; the API applies the data scope) + "View all" on the Work Orders page
          ...(showWorkOrders
            ? [
                {
                  id: "work-orders",
                  label: "Work Orders",
                  count: workOrders.length,
                  content: workOrders.length ? (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <Link href={`/work-orders?unitId=${unit.id}`} className="text-small font-medium text-primary-600 hover:underline">
                          View all on the Work Orders page
                        </Link>
                      </div>
                      <WorkOrdersTable data={workOrders} can={READ_ONLY} compact />
                    </div>
                  ) : (
                    <EmptyState icon={Wrench} title="No work orders yet" description="Work orders for this unit will appear here." />
                  ),
                },
              ]
            : []),
          // Everything that happened here — loaded only when the tab is opened
          {
            id: "history",
            label: "History",
            content: historyOpen ? (
              <Suspense fallback={<HistorySkeleton />}>
                <HistoryPanel kind="units" id={unit.id} filters={readHistoryFilters(query)} canExport={userCan(user, "reports.export")} />
              </Suspense>
            ) : (
              <HistoryTabLoader />
            ),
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
