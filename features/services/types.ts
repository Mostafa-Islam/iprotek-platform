/**
 * File: features/services/types.ts
 * Purpose: ⚠ Shapes of the Resident Services API (Step 43, module "services"): the catalogue, service requests (office + resident), the
 *          move-in / move-out forms. Client-safe, no "@/" imports (status.test.mts runs it).
 */
export const SERVICE_CATEGORIES = ["CLEANING", "CAR_WASH", "OTHER"] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];
export const RESIDENT_TYPES = ["owner", "member", "master_tenant", "tenant_member"] as const;
export type ResidentType = (typeof RESIDENT_TYPES)[number];

// 7 entries, 0 = Sunday; null = closed that day
export type OpeningHours = ({ open: string; close: string } | null)[];

// ---------- Catalogue ----------

export type Service = {
    id: string;
    code: string;
    name: string;
    nameAr: string | null;
    category: ServiceCategory;
    description: string | null;
    price: number | null; // QAR; null = free
    durationMinutes: number;
    openingHours: OpeningHours;
    capacity: number; // requests per slot
    minNoticeHours: number;
    maxAdvanceDays: number;
    cancelCutoffHours: number;
    allowedTypes: ResidentType[];
    requiresApproval: boolean;
    status: "ACTIVE" | "INACTIVE";
    buildings: { id: string; name: string }[]; // none = every building
    hasImage: boolean;
    requestCount: number;
    canEdit: boolean; // false = also offered outside my buildings
};
export type ServiceFormOptions = { buildings: { id: string; name: string }[]; allBuildings: boolean };

export type Slot = { start: string; end: string; state: "free" | "full" | "closed" | "past"; left: number };
export type Slots = { today: string; lastDay: string; days: { date: string; cells: Slot[] }[] };

// ---------- Service requests ----------

export const REQUEST_STATUSES = ["REQUESTED", "APPROVED", "REJECTED", "SCHEDULED", "IN_PROGRESS", "DONE", "CANCELLED"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REQUEST_VIEWS = ["to-approve", "to-assign", "today", "upcoming"] as const;
export type RequestView = (typeof REQUEST_VIEWS)[number];

export type ServiceRequest = {
    id: string;
    code: string;
    serviceId: string;
    serviceCode: string;
    serviceName: string;
    category: ServiceCategory;
    buildingId: string;
    buildingName: string;
    unitId: string;
    unitNumber: string;
    residentName: string;
    startsAt: string;
    endsAt: string;
    day: string; // YYYY-MM-DD
    status: RequestStatus;
    notes: string | null;
    officeNotes: string | null;
    carPlate: string | null;
    parkingSpot: string | null;
    staffId: string | null;
    vendorId: string | null;
    assigneeName: string | null;
    price: number | null;
    charged: boolean;
    chargedAt: string | null;
    chargedByName: string | null;
    source: "RESIDENT" | "OFFICE" | "SYSTEM";
    createdByName: string;
    createdAt: string;
    decidedByName: string | null;
    decidedAt: string | null;
    reason: string | null;
    completedAt: string | null;
    doneNotes: string | null;
    photoCount: number;
};

export type RequestCounts = { toApprove: number; toAssign: number; today: number; upcoming: number; toCharge: number };
export type RequestList = { rows: ServiceRequest[]; counts: RequestCounts; today: string; truncated: boolean };

export type RequestEvent = { id: string; type: string; note: string | null; actorType: string; actorName: string; at: string };
export type ServiceRequestDetail = ServiceRequest & {
    photos: { id: string; fileName: string; uploadedByName: string; createdAt: string }[];
    events: RequestEvent[];
    rating: { stars: number; comment: string | null; createdAt: string } | null;
};

export type RequestFormOptions = {
    staff: { id: string; name: string; jobTitle: string }[];
    vendors: { id: string; name: string }[]; // empty without Asset & Maintenance
    services: { id: string; name: string; category: ServiceCategory; price: number | null; buildingIds: string[] }[];
    residents: { id: string; name: string; unitNumber: string; buildingId: string }[];
};

// What the user may do with requests
export type RequestCan = { create: boolean; edit: boolean; approve: boolean };

// ---------- Residents ----------

export type MyRequest = Pick<ServiceRequest, "id" | "code" | "serviceId" | "serviceName" | "category" | "startsAt" | "endsAt" | "status" | "notes" | "carPlate" | "parkingSpot" | "price" | "assigneeName" | "reason" | "doneNotes" | "completedAt" | "unitNumber"> & {
    cancelCutoffHours: number;
    canCancel: boolean;
};
export type MyServices = { resident: boolean; unitNumber: string | null; buildingName: string | null; blockedReason: string | null; requests: MyRequest[] };

export type OfferedService = Pick<Service, "id" | "name" | "nameAr" | "category" | "description" | "price" | "durationMinutes" | "openingHours" | "minNoticeHours" | "maxAdvanceDays" | "cancelCutoffHours" | "requiresApproval" | "hasImage"> & { canOrder: boolean };

// ---------- Move-in / move-out forms ----------

export const INSPECTION_STATUSES = ["OPEN", "SIGNED", "UNSIGNED", "CANCELLED"] as const;
export type InspectionStatus = (typeof INSPECTION_STATUSES)[number];
export const INSPECTION_KINDS = ["MOVE_IN", "MOVE_OUT"] as const;
export type InspectionKind = (typeof INSPECTION_KINDS)[number];
export const CONDITIONS = ["GOOD", "FAIR", "DAMAGED"] as const;
export type Condition = (typeof CONDITIONS)[number];
export type Party = "STAFF" | "RESIDENT";

export type InspectionRow = {
    id: string;
    code: string;
    kind: InspectionKind;
    status: InspectionStatus;
    residentName: string;
    unitId: string;
    unitNumber: string;
    buildingId: string;
    buildingName: string;
    movedInOn: string;
    movedOutOn: string | null;
    inspectedOn: string | null;
    closedAt: string | null;
    createdAt: string;
    signedBy: Party[];
    damagedCount: number;
};
export type InspectionList = { rows: InspectionRow[]; counts: { openMoveIn: number; openMoveOut: number; signed: number; unsigned: number }; truncated: boolean };

export type FormPhoto = { id: string; fileName: string };
export type InspectionItem = {
    id: string;
    room: string;
    name: string;
    condition: Condition | null;
    note: string | null;
    photos: FormPhoto[];
    before: { condition: Condition | null; note: string | null } | null; // the same item at the move-in
    workOrderId: string | null;
    workOrderCode: string | null;
    depositClaimId: string | null;
    claimAmount: number | null;
};
export type MeterType = "ELECTRICITY" | "WATER";
export type InspectionMeter = { id: string; type: MeterType; meterNumber: string | null; reading: number | null; before: number | null; photos: FormPhoto[] };

export type Inspection = Omit<InspectionRow, "signedBy" | "damagedCount" | "createdAt"> & {
    notes: string | null;
    closedByName: string | null;
    closeReason: string | null;
    cancelledAt: string | null;
    cancelReason: string | null;
    hasPdf: boolean;
    moveIn: { id: string; code: string; status: InspectionStatus } | null;
    editProblem: string | null; // why it can't be changed; null = it can
    items: InspectionItem[];
    meters: InspectionMeter[];
    keys: { id: string; name: string; count: number | null; before: number | null }[];
    signatures: { party: Party; name: string; signedAt: string; recordedByName: string }[];
    canDeduct: boolean;
    canOrder: boolean;
    workOrderCategories: { id: string; name: string }[];
};

// Stays that can still get a form by hand
export type InspectionStay = { id: string; residentName: string; unitNumber: string; buildingName: string; movedInOn: string; movedOutOn: string | null; has: InspectionKind[] };

export type InspectionCan = { create: boolean; edit: boolean; approve: boolean };

export type MyForm = Pick<InspectionRow, "id" | "code" | "kind" | "status" | "inspectedOn" | "closedAt" | "buildingName" | "unitNumber">;
export type MyForms = { resident: boolean; forms: MyForm[] };
