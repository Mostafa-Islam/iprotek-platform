// Fake logged-in user + company + permissions, used until real login/back end is ready.
import type { ModuleKey } from "@/config/modules";

// Shape of a session: who is logged in, their company, and what they can do
export type Session = {
    user: { id: string; name: string; initials: string; title: string; role: string };
    company: {
        id: string;
        name: string;
        location: string;
        modules: ModuleKey[]; // modules iProtek enabled for this company
    };
    permissions: string[];  // what the user's role allows, e.g. ["users.view"]
};

export const mockSession: Session = {
    user: { id: "USR-0001", name: "Ahmed Al-Kuwari", initials: "AK", title: "IMS Manager", role: "Company Admin" },
    company: {
        id: "TNT-0001",
        name: "IMS Facility Management",
        location: "Doha, QA",
        // Remove "maintenance" to test → the Asset & Maintenance menu items disappear
        modules: ["locations", "users", "maintenance", "reports", "audit", "settings"],
    },
    // "*" = full access (Company Admin)
    permissions: ["*"],
};