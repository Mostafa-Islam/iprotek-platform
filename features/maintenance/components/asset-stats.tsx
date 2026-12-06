/**
 * File: features/maintenance/components/asset-stats.tsx
 * Purpose: 4 stat cards above the assets list: total, under maintenance, out of service,
 *          warranty expiring soon (≤ 30 days; the caption counts the expired ones).
 */
import { AlertTriangle, Boxes, ShieldAlert, Wrench } from "lucide-react";
import StatCard from "@/components/ui/stat-card";
import { WARRANTY_SOON_DAYS, warrantyState } from "../tones";
import type { Asset } from "../types";

export default function AssetStats({ assets }: { assets: Asset[] }) {
    const count = (test: (a: Asset) => boolean) => assets.filter(test).length;

    const active = count((a) => a.status === "ACTIVE");
    const underMaintenance = count((a) => a.status === "UNDER_MAINTENANCE");
    const outOfService = count((a) => a.status === "OUT_OF_SERVICE");
    // Disposed assets no longer matter for warranty
    const soon = count((a) => a.status !== "DISPOSED" && warrantyState(a.warrantyDays) === "soon");
    const expired = count((a) => a.status !== "DISPOSED" && warrantyState(a.warrantyDays) === "expired");

    return (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Boxes} label="Total Assets" value={assets.length} caption={`${active} active`} tone="primary" />
            <StatCard icon={Wrench} label="Under Maintenance" value={underMaintenance} caption="Being repaired now" tone="warning" />
            <StatCard icon={AlertTriangle} label="Out of Service" value={outOfService} caption="Not working" tone="danger" />
            <StatCard icon={ShieldAlert} label="Warranty Expiring" value={soon} caption={`Within ${WARRANTY_SOON_DAYS} days • ${expired} expired`} tone="purple" />
        </div>
    );
}
