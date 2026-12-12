/**
 * File: features/users/components/resident-stays.tsx
 * Purpose: "Stays" tab of the resident page: every unit the resident lived in, move-in → move-out (newest first).
 *          Stays are written only by the API (ResidentsService) — this tab only shows them.
 */
import Link from "next/link";
import { Home } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import { formatDate } from "@/lib/format";
import type { ResidentStay } from "../types";

export default function ResidentStays({ stays }: { stays: ResidentStay[] }) {
    if (stays.length === 0) return <EmptyState icon={Home} title="No stays recorded" description="Stays start when a resident is added to a unit." />;
    return (
        <div className="overflow-x-auto rounded-card border border-border bg-surface shadow-card">
            <table className="w-full text-start text-body">
                <thead className="border-b border-border bg-bg text-small text-ink-2">
                    <tr>
                        <th className="px-4 py-3 text-start font-medium">Unit</th>
                        <th className="px-4 py-3 text-start font-medium">Moved in</th>
                        <th className="px-4 py-3 text-start font-medium">Moved out</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {stays.map((s) => (
                        <tr key={s.id}>
                            <td className="px-4 py-3">
                                <Link href={`/locations/units/${s.unitId}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                    {s.unitNumber}
                                </Link>
                                <p className="text-caption text-ink-3">{s.buildingName}</p>
                            </td>
                            <td className="px-4 py-3">{formatDate(s.movedInOn)}</td>
                            <td className="px-4 py-3">{s.movedOutOn ? formatDate(s.movedOutOn) : <Badge tone="success" dot>Living here</Badge>}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
