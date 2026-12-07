/**
 * File: features/maintenance/parts/components/part-stats.tsx
 * Purpose: 4 stat cards above the parts list: Total parts, Low stock, Out of stock, Stock value (QAR).
 *          Computed by the API over ALL parts with the same rule as the list badge and filter
 *          (total of all stores: Out = 0, Low = above 0 and ≤ reorder level).
 */
import { AlertTriangle, Package, PackageX, Wallet } from "lucide-react";
import StatCard from "@/components/ui/stat-card";
import { formatMoney } from "@/lib/format";
import type { PartStats as Stats } from "../types";

export default function PartStats({ stats }: { stats: Stats }) {
    return (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Package} label="Total parts" value={stats.total} caption={stats.inactive ? `${stats.inactive} inactive` : "All active"} tone="primary" />
            <StatCard icon={AlertTriangle} label="Low stock" value={stats.low} caption="At or below the reorder level" tone="warning" />
            <StatCard icon={PackageX} label="Out of stock" value={stats.out} caption="Nothing left in any store" tone="danger" />
            <StatCard icon={Wallet} label="Stock value" value={formatMoney(stats.stockValue)} caption="On hand × unit cost" tone="success" />
        </div>
    );
}
