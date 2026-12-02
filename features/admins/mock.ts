/**
 * File: features/admins/mock.ts
 * Purpose: Fake admins until the back end is ready. Only data.ts should import this file.
 */
import type { Admin } from "./types";

export const ADMINS: Admin[] = [
    { id: "ADM-001", name: "iProtek Master", jobTitle: "Platform Owner", email: "master@iprotek.qa", phone: "+974 4411 0001", roleId: "ROLE-001", buildingIds: [], tags: ["iProtek"], status: "active", statusDate: "2026-12-01", lastLogin: "2026-12-02T08:15:00" },
    { id: "ADM-002", name: "iProtek Support", jobTitle: "Support Engineer", email: "support@iprotek.qa", phone: "+974 4411 0002", roleId: "ROLE-001", buildingIds: [], tags: ["iProtek"], status: "active", statusDate: "2026-11-23", lastLogin: "2026-12-01T16:40:00" },
    { id: "ADM-003", name: "Ahmed Al-Kuwari", jobTitle: "IMS Manager", idType: "QID", idNumber: "28463400123", email: "ahmed.k@ims.qa", phone: "+974 5512 3456", roleId: "ROLE-001", buildingIds: [], tags: [], status: "active", statusDate: "2026-12-02", lastLogin: "2026-12-02T09:02:00" },
    { id: "ADM-004", name: "Fatima Al-Thani", jobTitle: "Property Manager", idType: "QID", idNumber: "29063400456", email: "fatima.t@ims.qa", phone: "+974 5533 7788", roleId: "ROLE-002", buildingIds: ["BLD-002", "BLD-004"], tags: ["Pearl", "Lusail"], status: "active", statusDate: "2026-11-25", lastLogin: "2026-12-01T13:20:00" },
    { id: "ADM-005", name: "Rajesh Kumar", jobTitle: "Maintenance Supervisor", idType: "Work Permit", idNumber: "WP-7731902", email: "rajesh.k@ims.qa", phone: "+974 6611 2233", roleId: "ROLE-003", buildingIds: ["BLD-001", "BLD-002", "BLD-003"], tags: ["MEP"], status: "active", statusDate: "2026-11-28", lastLogin: "2026-12-02T07:45:00" },
    { id: "ADM-006", name: "Mohammed Saleh", jobTitle: "HVAC Technician", idType: "QID", idNumber: "27963400789", email: "m.saleh@ims.qa", phone: "+974 7012 4455", roleId: "ROLE-004", buildingIds: ["BLD-002"], tags: ["HVAC"], status: "active", statusDate: "2026-11-30", lastLogin: "2026-12-02T06:58:00" },
    { id: "ADM-007", name: "Joseph Mathew", jobTitle: "Electrician", idType: "Work Permit", idNumber: "WP-8820114", email: "joseph.m@ims.qa", phone: "+974 7099 1200", roleId: "ROLE-004", buildingIds: ["BLD-001", "BLD-004"], tags: ["Electrical"], status: "pending", statusDate: "2026-12-01" },
    { id: "ADM-008", name: "Khalid Ibrahim", jobTitle: "Security Supervisor", idType: "QID", idNumber: "28163400951", email: "khalid.i@ims.qa", phone: "+974 5577 9900", roleId: "ROLE-005", buildingIds: ["BLD-002"], tags: ["Security"], status: "inactive", statusDate: "2026-12-01" },
];