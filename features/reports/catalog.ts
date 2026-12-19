/**
 * File: features/reports/catalog.ts
 * Purpose: The reports shown on the /reports landing page (core, client-safe DATA — no module code imported):
 *          key (same as the API's REPORT_KEYS), title, description, the module it belongs to (cards hide without
 *          the module), icon, and api = the API path of the report when it isn't "/reports/<key>" (the export proxy uses it;
 *          the Maintenance module owns "/reports/:key", other modules have their own prefix). A new module adds its reports
 *          here as data; their pages live in the module.
 */
import { Banknote, Bug, CalendarCheck, CalendarCheck2, CalendarClock, CalendarRange, ClipboardList, Crown, DoorOpen, FileSpreadsheet, Gauge, Handshake, HardHat, Hourglass, Landmark, Package, PiggyBank, ReceiptText, Boxes, Star, TicketPercent, UserRoundSearch, type LucideIcon } from "lucide-react";
import type { ModuleKey } from "@/config/modules";

export type ReportInfo = {
    key: string;
    title: string;
    description: string;
    module: ModuleKey;
    icon: LucideIcon;
    api?: string; // API path of the report (default "/reports/<key>"); "/export" is added for the Excel file
};

export const REPORTS: ReportInfo[] = [
    { key: "work-orders", title: "Work Orders Summary", description: "Counts by status, priority, category and building; overdue; average response and completion time", module: "maintenance", icon: Gauge },
    { key: "technicians", title: "Technician Performance", description: "Assigned, completed and overdue work orders and average completion time per technician", module: "maintenance", icon: HardHat },
    { key: "ppm", title: "PPM Compliance", description: "Planned vs completed vs overdue preventive maintenance per month or week, and the compliance rate", module: "maintenance", icon: CalendarCheck },
    { key: "assets", title: "Assets", description: "Assets by status, category and building, with work orders and parts cost per asset", module: "maintenance", icon: Boxes },
    { key: "parts", title: "Spare Parts", description: "Current stock, low-stock list, movements in the period and parts used per work order", module: "maintenance", icon: Package },
    { key: "work-requests", title: "Work Requests", description: "Residents' requests by building and status; average time to convert and to close", module: "maintenance", icon: ClipboardList },
    // Step 36 (DLP tracking)
    // Step 37 (Facility Booking)
    { key: "facility-usage", title: "Facility Usage", description: "Bookings, hours used, people and no-shows per facility and building; bookings waiting or not marked", module: "facilities", icon: CalendarRange, api: "/facility-reports/usage" },
    // Leasing & Contracts (Step 38)
    { key: "occupancy", title: "Occupancy & Vacancy", description: "Leased, under offer and vacant units per building, the vacancy rate and how long units stay empty", module: "leasing", icon: DoorOpen, api: "/leasing-reports/occupancy" },
    { key: "lease-expiry", title: "Leases Expiring", description: "Leases and management agreements ending in the period, ended but not renewed, rent at stake", module: "leasing", icon: CalendarClock, api: "/leasing-reports/lease-expiry" },
    { key: "pipeline", title: "Leasing Pipeline", description: "Enquiries by stage, source and officer; conversion, days to a contract, lost reasons, rent vs asking", module: "leasing", icon: UserRoundSearch, api: "/leasing-reports/pipeline" },
    // Rent, cheques, deposits (Step 39; the API also needs rent.view)
    { key: "rent-collection", title: "Rent Collection", description: "Rent billed, collected and outstanding per month and building", module: "leasing", icon: Banknote, api: "/rent-reports/rent-collection" },
    { key: "arrears-aging", title: "Arrears Aging", description: "Overdue rent per tenant today: up to 30, 60, 90 days and older", module: "leasing", icon: Hourglass, api: "/rent-reports/arrears-aging" },
    { key: "cheque-register", title: "Cheque Register", description: "Post-dated cheques by cheque date: in hand, at the bank, cleared, bounced, bank charges", module: "leasing", icon: Landmark, api: "/rent-reports/cheque-register" },
    { key: "deposits-held", title: "Deposits Held", description: "Booking and security deposits held today, agreed vs held, top-ups due, to refund", module: "leasing", icon: PiggyBank, api: "/rent-reports/deposits-held" },
    // Owner invoices and commissions (Step 40; the API also needs owner-billing.view)
    { key: "owner-statement-summary", title: "Owner Statement Summary", description: "Per owner and period: rent collected, what is taken off, the net and what was paid to the owner", module: "leasing", icon: FileSpreadsheet, api: "/owner-reports/owner-statement-summary" },
    { key: "management-fee-income", title: "Management Fee Income", description: "Management fees, extra works and commissions invoiced per month and agreement, and what is unpaid", module: "leasing", icon: ReceiptText, api: "/owner-reports/management-fee-income" },
    { key: "commissions", title: "Commissions", description: "Agents' commissions of the leases activated in the period: to pay, paid, and who pays them", module: "leasing", icon: Handshake, api: "/owner-reports/commissions" },
    { key: "defects", title: "Contractor Defects (DLP)", description: "Defects reported after handover per contractor: open, overdue, fixed within the fix-by date, days to rectify, back-charges", module: "maintenance", icon: Bug },
    // Step 43 (core: work orders and service requests, whatever the company has; the API also needs ratings.view)
    { key: "ratings", title: "Ratings", description: "What residents say: average stars per technician, vendor, category and service, and the low ratings", module: "users", icon: Star, api: "/rating-reports/ratings" },
    // Step 44 (Privileges & Classes)
    { key: "card-holders", title: "Privilege Card Holders", description: "Valid cards per tier today, who holds them, and the cards made and ended in the period", module: "privileges", icon: Crown, api: "/privilege-reports/card-holders" },
    { key: "offer-redemptions", title: "Offer Redemptions", description: "How often each partner's offers were used, per month, offer and tier", module: "privileges", icon: TicketPercent, api: "/privilege-reports/offer-redemptions" },
    { key: "class-attendance", title: "Class Attendance", description: "Seats booked, waitlists and who came, per class date", module: "privileges", icon: CalendarCheck2, api: "/privilege-reports/class-attendance" },
];

// One report by key (undefined = unknown → 404)
export const reportInfo = (key: string) => REPORTS.find((r) => r.key === key);
