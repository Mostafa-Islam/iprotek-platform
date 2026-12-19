/**
 * File: config/modules.ts
 * Purpose: Master list of platform modules, their features and the permission actions.
 * Used by: sidebar (show/hide), the role permission matrix (rows/columns), company plans.
 * To add a new module → add it to MODULES and its features to MODULE_FEATURES.
 * Permission strings look like "<feature>.<action>", e.g. "buildings.edit".
 * One module key = one folder (src/<key>/, features/<key>/) = one subscription later.
 * ⚠ The API keeps a MIRROR of this list in src/auth/permission-list.ts: when adding or renaming
 *   a permission, update BOTH files in the same step (CLAUDE.md §6.8).
 * ⚠ Core vs sellable modules are mirrored too: API src/subscriptions/module-list.ts (CORE_MODULES,
 *   SELLABLE_MODULES) and config/platform.ts (SELLABLE_MODULES). Which modules a company has comes from
 *   /auth/me (company.modules), set in the Super Admin portal.
 */

// ---------- Modules (key: label) ----------
export const MODULES = {
    locations: "Locations",
    users: "People", // residents, staff, admins, roles
    maintenance: "Asset & Maintenance",
    facilities: "Facility Booking", // Step 37
    visitors: "Visitor Management",
    patrolling: "Patrolling",
    leasing: "Leasing & Contracts", // Step 38 (replaced the "tenants" placeholder)
    communication: "Communication", // Step 42
    services: "Resident Services", // Step 43
    privileges: "Privileges & Classes", // Step 44
    assistant: "AI Assistant", // Step 44
    whatsapp: "WhatsApp", // Step 44
    reports: "Reports",
    audit: "Audit Log",
    settings: "Settings", // core: company settings
} as const;

// ModuleKey = "locations" | "users" | "maintenance" | ...
export type ModuleKey = keyof typeof MODULES;

// Core modules: every company always has them (the Super Admin portal never sells / removes them).
// Reports and Audit Log are core too (cross-cutting, every company needs them).
// Other modules may only import core, never each other.
export const CORE_MODULES: readonly ModuleKey[] = ["locations", "users", "settings", "reports", "audit"];

// ---------- Actions (columns of the permission matrix) ----------
export const ACTIONS = ["view", "create", "edit", "delete", "approve", "export"] as const;
export type Action = (typeof ACTIONS)[number];

// Column labels
export const ACTION_LABEL: Record<Action, string> = {
    view: "View",
    create: "Add",
    edit: "Edit",
    delete: "Delete",
    approve: "Approve",
    export: "Export",
};

// ---------- Features inside each module (rows of the permission matrix) ----------
// "actions" = which actions make sense for that feature (others are shown as "—")
export type Feature = { key: string; label: string; actions: readonly Action[] };

const CRUD: readonly Action[] = ["view", "create", "edit", "delete", "export"];
const ALL: readonly Action[] = ACTIONS;

export const MODULE_FEATURES: Record<ModuleKey, Feature[]> = {
    locations: [
        { key: "buildings", label: "Buildings", actions: CRUD },
        { key: "levels", label: "Levels", actions: CRUD },
        { key: "units", label: "Units", actions: CRUD },
    ],
    users: [
        { key: "residents", label: "Users (Residents)", actions: ALL },
        // Personal documents of residents (QID, passport, lease…): apart from residents.view on purpose —
        // the Auditor role does NOT get them; Edit = upload, change details, delete
        { key: "resident-documents", label: "Resident Documents", actions: ["view", "edit"] },
        { key: "staff", label: "Staff", actions: CRUD }, // core: used by Maintenance and TimeTec TA
        { key: "admins", label: "Admins", actions: CRUD },
        { key: "roles", label: "Roles & Permissions", actions: ["view", "create", "edit", "delete"] },
        // Ratings of finished jobs (Step 43, core): View = the office list and report · Edit = handle a low rating · Add = residents rate
        { key: "ratings", label: "Ratings", actions: ["view", "create", "edit"] },
    ],
    maintenance: [
        { key: "assets", label: "Assets", actions: CRUD },
        // Asset, part, work-order and PM categories (Settings → Categories)
        { key: "categories", label: "Categories", actions: ["view", "create", "edit", "delete"] },
        { key: "work-orders", label: "Work Orders", actions: ALL },
        // Requesters send requests; "Approve" = review (approve / reject / convert to a work order)
        { key: "work-requests", label: "Work Requests", actions: ["view", "create", "approve"] },
        { key: "ppm", label: "Preventive Maintenance", actions: ALL },
        // DLP tracking (Step 36): contractor defect liability periods per building
        { key: "dlp-periods", label: "DLP Periods", actions: ["view", "create", "edit", "delete"] },
        // Defects: Add = report · Edit = details, photos, send to contractor, inspection, rectified ·
        // Approve = eligibility / override, verify & close, reopen, convert to a work order
        { key: "defects", label: "Defects (DLP)", actions: ALL },
        // Parts, stock (receive / adjust / transfer) and stores (Settings → Stores)
        { key: "spare-parts", label: "Spare Parts", actions: CRUD },
        { key: "vendors", label: "Vendors", actions: CRUD }, // external contractors / suppliers
        // Residents' "My appointments" (Step 35): see / confirm / ask to move their own unit's visits.
        // The office books visits with Work Orders view / edit — not with this row.
        { key: "appointments", label: "My Appointments (residents)", actions: ["view", "edit"] },
    ],
    // Facility Booking (Step 37). Office: View = facilities, bookings, closures · Add = facilities, closures, unit blocks,
    // book for a resident · Edit = facility rules / photos, office notes · Delete = facilities, closures, unit blocks ·
    // Approve = approve / reject, cancel, completed / no-show, override the booking rules · Export = usage report
    facilities: [
        { key: "facilities", label: "Facilities & Bookings", actions: ALL },
        // Residents' "Book a facility" / "My Bookings": their own unit only; Add = book + cancel before the cut-off
        { key: "bookings", label: "My Bookings (residents)", actions: ["view", "create"] },
    ],
    visitors: [
        { key: "visitors", label: "Visitors", actions: ALL },
        { key: "vehicles", label: "Vehicles", actions: CRUD },
    ],
    patrolling: [{ key: "patrols", label: "Patrols", actions: ALL }],
    // Leasing & Contracts (Step 38): enquiries, viewings, offers, tenant leases, owner management agreements, parties,
    // leasable unit data · Approve = offer approval, activation (move-in), notice, termination / close as expired.
    // Contract Documents = signed contracts, ID copies… (personal data: every open is in the audit log; never the Auditor).
    leasing: [
        { key: "leasing", label: "Leasing & Contracts", actions: ALL },
        { key: "contract-documents", label: "Contract Documents", actions: ["view", "edit"] },
        // Rent schedule, payments, cheques, deposits (Step 39). Add = receive money and cheques · Edit = cheque steps, ask for
        // and pay out a deposit refund · Approve = void, waive, forfeit, approve deposit refunds
        { key: "rent", label: "Rent, Cheques & Deposits", actions: ["view", "create", "edit", "approve", "export"] },
        // Owner invoices, statements, remittances, commissions (Step 40). Add = generate invoices, record payments and
        // remittances · Edit = draft lines, cancel a draft, pay a commission · Approve = issue, void, approve / cancel commissions
        { key: "owner-billing", label: "Owner Invoices & Commissions", actions: ["view", "create", "edit", "approve", "export"] },
    ],
    // Communication (Step 42). Office: Add / Edit / Delete = drafts · Approve = publish, archive, send, schedule, cancel an event, and
    // change something residents already see · Export = the attendee list of an event
    communication: [
        { key: "announcements", label: "Announcements", actions: ["view", "create", "edit", "delete", "approve"] },
        { key: "newsletters", label: "Newsletters & Memos", actions: ["view", "create", "edit", "delete", "approve"] },
        { key: "events", label: "Events", actions: ALL },
        // Residents' Welcome home, Messages and My Events: only what is for them; Edit = answer an event
        { key: "community", label: "My Community (residents)", actions: ["view", "edit"] },
    ],
    // Resident Services (Step 43). Requests: Add = order for a resident · Edit = start, done, photos, notes · Approve = approve / reject,
    // assign, charge, cancel. Forms (signatures, photos of homes = personal data, never the Auditor): Add = by hand · Edit = fill in,
    // sign, use damages · Approve = close without the resident, cancel
    services: [
        { key: "services", label: "Service Catalogue", actions: ["view", "create", "edit", "delete"] },
        { key: "service-requests", label: "Service Requests", actions: ["view", "create", "edit", "approve"] },
        { key: "my-services", label: "My Services (residents)", actions: ["view", "create"] },
        { key: "inspections", label: "Move-in / Move-out Forms", actions: ["view", "create", "edit", "approve"] },
        { key: "my-inspections", label: "My Forms (residents)", actions: ["view"] },
    ],
    // Privileges & Classes (Step 44). Cards: Add / Edit / Delete = tiers, partners, offers · Edit = also give, renew and end cards, make a
    // partner's page link. Classes: Edit = also attendees, attendance, cancel a date · Export = the attendee list
    privileges: [
        { key: "privileges", label: "Privilege Cards & Partners", actions: CRUD },
        { key: "classes", label: "Classes", actions: CRUD },
        { key: "my-privileges", label: "My Card & Classes (residents)", actions: ["view", "create"] },
    ],
    // AI assistant (Step 44). Transcripts = what residents wrote (personal data, every opening is in the audit log; never the Auditor)
    assistant: [
        { key: "assistant", label: "Assistant: Knowledge & Usage", actions: ["view", "edit"] },
        { key: "assistant-transcripts", label: "Assistant Conversations", actions: ["view"] },
        { key: "my-assistant", label: "Ask the Assistant (residents)", actions: ["view", "create"] },
    ],
    // WhatsApp (Step 44): phone numbers and messages = personal data, never the Auditor; Edit = reply
    whatsapp: [{ key: "whatsapp", label: "WhatsApp Inbox", actions: ["view", "edit"] }],
    reports: [{ key: "reports", label: "Reports", actions: ["view", "export"] }],
    audit: [{ key: "audit-log", label: "Audit Log", actions: ["view", "export"] }],
    // Only "Full Access" edits settings by default
    settings: [
        { key: "settings", label: "Company Settings", actions: ["view", "edit"] },
        // Emails sent to owners and tenants (Step 41): addresses are personal data → never the Auditor; Edit = send again
        { key: "email-log", label: "Email Log", actions: ["view", "edit"] },
    ],
};

// Every permission string that exists, e.g. ["buildings.view", "buildings.create", …]
export const ALL_PERMISSIONS: string[] = Object.values(MODULE_FEATURES)
    .flat()
    .flatMap((f) => f.actions.map((a) => `${f.key}.${a}`));