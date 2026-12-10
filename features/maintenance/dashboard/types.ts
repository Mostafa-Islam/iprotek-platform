/**
 * File: features/maintenance/dashboard/types.ts
 * Purpose: Shape of GET /maintenance/dashboard (Asset & Maintenance widgets, client-safe).
 *          view "company" (scope all / assigned) or "own" (scope own); a missing / undefined part = not allowed.
 *          ⚠ Mirrors the API's MaintenanceDashboardService result.
 */
import type { StockStatus } from "../parts/types";
import type { WorkOrderPriority, WorkOrderStatus } from "../work-orders/types";
import type { WorkRequestStatus } from "../work-requests/types";

export type DashboardWorkOrder = {
    id: string;
    woNumber: string;
    title: string;
    status: WorkOrderStatus;
    priority: WorkOrderPriority | null;
    dueDate: string | null; // plain date
    buildingName: string;
    overdue: boolean;
};

type Top<T> = { total: number; rows: T[] };

export type CompanyDashboard = {
    view: "company";
    today: string;
    kpis: {
        openWorkOrders?: number;
        overdue?: number;
        dueToday?: number;
        completedThisMonth?: number;
        ppmCompliance?: { value: number | null; onTime: number; due: number; from: string; to: string };
        waitingReview?: number;
        underMaintenance?: number;
        stock?: { low: number; out: number };
    };
    trend?: { from: string; to: string; created: number; completed: number; days: { date: string; label: string; created: number; completed: number }[] };
    lists: {
        overdueWorkOrders?: Top<DashboardWorkOrder>;
        requestsToReview?: Top<{ id: string; requestNumber: string; title: string; status: WorkRequestStatus; createdAt: string; requesterName: string; buildingName: string }>;
        ppmDue?: Top<{ id: string; planNumber: string; title: string; upcomingDue: string | null; buildingName: string }>;
        lowStock?: Top<{ id: string; partCode: string; name: string; onHand: number; minQuantity: number; unit: string; stockStatus: StockStatus }>;
        warranties?: Top<{ id: string; assetCode: string; name: string; warrantyExpiry: string | null; warrantyDays: number | null; buildingName: string }>;
    };
};

export type OwnDashboard = {
    view: "own";
    today: string;
    myWork?: { dueToday: number; overdue: number; inProgress: number; checklists: number; next: DashboardWorkOrder[] };
    myRequests?: { open: number; canCreate: boolean; latest: { id: string; requestNumber: string; title: string; status: WorkRequestStatus; createdAt: string }[] };
};

export type MaintenanceDashboard = CompanyDashboard | OwnDashboard;
