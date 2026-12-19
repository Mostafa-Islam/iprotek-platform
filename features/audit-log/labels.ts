/**
 * File: features/audit-log/labels.ts
 * Purpose: Readable labels, badge colors and links for the audit log (client-safe).
 *          Entity types are plain strings written by the API (src/audit/audit.types.ts AUDIT_ENTITY): a module that
 *          adds a type only needs a line here (unknown types are shown as they are).
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { AuditAction, AuditActorType } from "./types";

// ---------- Actions ----------

export const ACTION_LABEL: Record<AuditAction, string> = {
    CREATE: "Created",
    UPDATE: "Updated",
    DELETE: "Deleted",
    STATUS_CHANGE: "Status change",
    ASSIGN: "Assigned",
    CONVERT: "Converted",
    REJECT: "Rejected",
    STOCK_MOVEMENT: "Stock movement",
    IMPORT: "Import",
    EXPORT: "Export",
    LOGIN: "Login",
    PORTAL_ACCESS: "Portal access",
    SUPPORT_VISIT: "Support visit",
    DOWNLOAD: "Document opened", // resident documents: every open / download (Step 34)
};

export const ACTION_TONE: Record<AuditAction, BadgeTone> = {
    CREATE: "success",
    UPDATE: "primary",
    DELETE: "danger",
    STATUS_CHANGE: "warning",
    ASSIGN: "indigo",
    CONVERT: "teal",
    REJECT: "danger",
    STOCK_MOVEMENT: "teal",
    IMPORT: "purple",
    EXPORT: "purple",
    LOGIN: "neutral",
    PORTAL_ACCESS: "indigo",
    SUPPORT_VISIT: "warning",
    DOWNLOAD: "neutral",
};

export const ACTION_OPTIONS = (Object.keys(ACTION_LABEL) as AuditAction[]).map((value) => ({ value, label: ACTION_LABEL[value] }));

// ---------- Actors ----------

// ⚠ Same labels in the API's Excel export (src/audit/audit-logs.service.ts ACTOR_TYPE_LABEL) — change both
export const ACTOR_TYPE_LABEL: Record<AuditActorType, string> = {
    ADMIN: "Admin",
    STAFF: "Staff",
    RESIDENT: "Resident",
    PLATFORM: "iProtek Admin portal",
    SUPPORT: "iProtek support visit",
    SYSTEM: "System",
};

// Tooltip of the actor badge: what the type means
export const ACTOR_TYPE_HINT: Record<AuditActorType, string> = {
    ADMIN: "A company login (not linked to a staff or resident record)",
    STAFF: "The login of a staff member",
    RESIDENT: "The login of a resident",
    PLATFORM: "Changed by iProtek from the Super Admin portal (company profile, suspend / activate, modules)",
    SUPPORT: "Done by iProtek staff inside your company during a support visit (\"Enter company\")",
    SYSTEM: "Done automatically by the system (e.g. the PPM scheduler)",
};

// The stored name without the suffix the badge already says ("Omar (iProtek support)" → "Omar")
export function displayActorName(name: string, type: AuditActorType): string {
    if (type === "SUPPORT") return name.replace(/\s*\(iProtek support\)$/, "");
    if (type === "PLATFORM") return name.replace(/\s*\(iProtek\)$/, "");
    return name;
}

export const ACTOR_TYPE_TONE: Record<AuditActorType, BadgeTone> = {
    ADMIN: "primary",
    STAFF: "teal",
    RESIDENT: "purple",
    PLATFORM: "indigo",
    SUPPORT: "warning",
    SYSTEM: "neutral",
};

export const ACTOR_TYPE_OPTIONS = (Object.keys(ACTOR_TYPE_LABEL) as AuditActorType[]).map((value) => ({ value, label: ACTOR_TYPE_LABEL[value] }));

// ---------- Records (entity types) ----------

export const ENTITY_LABEL: Record<string, string> = {
    building: "Building",
    level: "Level",
    unit: "Unit",
    resident: "Resident",
    staff: "Staff",
    admin: "Admin",
    role: "Role",
    setting: "Settings",
    company: "Company",
    "support-visit": "Support visit",
    user: "Login",
    import: "Import",
    category: "Category",
    asset: "Asset",
    "work-order": "Work order",
    "work-request": "Work request",
    "ppm-plan": "PPM plan",
    vendor: "Vendor",
    store: "Store",
    part: "Spare part",
    "dlp-period": "DLP period", // Step 36
    defect: "Defect",
    facility: "Facility", // Step 37
    "facility-booking": "Facility booking",
    "facility-closure": "Facility closure",
    "facility-unit-block": "Booking block (unit)",
    announcement: "Announcement", // Step 42
    newsletter: "Newsletter",
    "community-event": "Event",
    "leasable-unit": "Unit leasing data", // Step 38 (entity id = the unit)
    "lease-party": "Owner / tenant",
    "lease-enquiry": "Leasing enquiry",
    "lease-offer": "Lease offer",
    contract: "Contract",
    "rent-payment": "Rent payment", // Step 39
    "rent-cheque": "Rent cheque",
    "lease-deposit": "Deposit",
    "owner-invoice": "Owner invoice", // Step 40
    commission: "Commission",
    email: "Email", // Step 41
    rating: "Rating", // Step 43
    service: "Service",
    "service-request": "Service request",
    inspection: "Move-in / move-out form",
    // Step 44
    secret: "Key of an external service",
    "notification-setting": "Notification settings",
    "privilege-tier": "Card tier",
    "privilege-card": "Privilege card",
    "privilege-partner": "Partner",
    "privilege-offer": "Partner offer",
    "community-class": "Class",
    knowledge: "Assistant knowledge",
    "assistant-conversation": "Assistant conversation",
    "whatsapp-contact": "WhatsApp conversation",
    "owner-report": "Owner report", // entity id = the agreement
    "audit-log": "Audit log",
};

export const entityLabel = (type: string) => ENTITY_LABEL[type] ?? type;

// Page of a record (only the ones with a detail page; deleted records simply give a 404)
export function entityHref(type: string, id: string | null): string | null {
    if (!id) return null;
    const pages: Record<string, string> = {
        building: `/locations/buildings/${id}`,
        unit: `/locations/units/${id}`,
        resident: `/users/${id}`, // resident detail page (Step 34)
        asset: `/assets/${id}`,
        "work-order": `/work-orders/${id}`,
        "work-request": `/work-requests/${id}`,
        "ppm-plan": `/ppm/${id}`,
        part: `/parts/${id}`,
        "dlp-period": `/dlp-periods/${id}`,
        defect: `/defects/${id}`,
        facility: `/facilities/${id}`,
        "facility-booking": `/bookings/${id}`,
        announcement: `/announcements/${id}`, // Step 42
        newsletter: `/newsletters/${id}`,
        "community-event": `/events/${id}`,
        "leasable-unit": `/locations/units/${id}`, // Step 38: the unit itself
        "lease-party": `/leasing/parties/${id}`,
        "lease-enquiry": `/leasing/enquiries/${id}`,
        "lease-offer": `/leasing/offers/${id}`,
        contract: `/contracts/${id}`,
        "owner-invoice": `/owner-invoices/${id}`, // Step 40
        "owner-report": `/contracts/${id}`, // Step 41: the management agreement
    };
    return pages[type] ?? null;
}

// "dueDate" → "Due date", "Stock in Main Store" stays as it is
export function fieldLabel(key: string): string {
    if (key.includes(" ")) return key;
    const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}
