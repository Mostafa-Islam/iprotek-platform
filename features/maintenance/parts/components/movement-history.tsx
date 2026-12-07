/**
 * File: features/maintenance/parts/components/movement-history.tsx
 * Purpose: Stock history of a part (newest first): when, type, store (→ store), quantity (+ / −),
 *          balance left in the store, unit cost of THAT movement, vendor / work order / invoice, note, who.
 *          Rows are never edited: stock changes only by adding movements.
 */
import Link from "next/link";
import { History } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatQuantity, MOVEMENT_LABEL, MOVEMENT_TONE } from "../tones";
import type { PartMovement, PartUnit } from "../types";

// "+10" / "−3" by type (ADJUST already carries its sign; TRANSFER moves without changing the total)
function signed(m: PartMovement, unit: PartUnit) {
    if (m.type === "ADJUST") return `${m.quantity >= 0 ? "+" : "−"}${formatQuantity(Math.abs(m.quantity), unit)}`;
    if (m.type === "ISSUE") return `−${formatQuantity(m.quantity, unit)}`;
    if (m.type === "TRANSFER") return formatQuantity(m.quantity, unit);
    return `+${formatQuantity(m.quantity, unit)}`;
}

export default function MovementHistory({ movements, unit }: { movements: PartMovement[]; unit: PartUnit }) {
    return (
        <SectionCard icon={History} title={`Movement History (${movements.length})`} description="Every stock change, with its own unit cost">
            {movements.length === 0 ? (
                <p className="text-ink-3">No stock movements yet — use Receive to add stock.</p>
            ) : (
                <div className="-mx-5 -my-5 overflow-x-auto">
                    <table className="w-full text-small">
                        <thead className="bg-bg text-start text-caption text-ink-3">
                            <tr>
                                <th className="px-4 py-2 text-start font-medium">When</th>
                                <th className="px-4 py-2 text-start font-medium">Type</th>
                                <th className="px-4 py-2 text-start font-medium">Store</th>
                                <th className="px-4 py-2 text-end font-medium">Quantity</th>
                                <th className="px-4 py-2 text-end font-medium">Left</th>
                                <th className="px-4 py-2 text-end font-medium">Unit cost</th>
                                <th className="px-4 py-2 text-start font-medium">Details</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {movements.map((m) => (
                                <tr key={m.id} className="align-top">
                                    <td className="px-4 py-2 whitespace-nowrap">
                                        <FormattedDate value={m.createdAt} time />
                                        <p className="text-caption text-ink-3">{m.actorName}</p>
                                    </td>
                                    <td className="px-4 py-2">
                                        <Badge tone={MOVEMENT_TONE[m.type]}>{MOVEMENT_LABEL[m.type]}</Badge>
                                    </td>
                                    <td className="px-4 py-2">
                                        {m.storeName}
                                        {m.toStoreName && <span className="text-ink-3"> → {m.toStoreName}</span>}
                                    </td>
                                    <td className={cn("px-4 py-2 text-end font-semibold tabular-nums", m.type === "ISSUE" || (m.type === "ADJUST" && m.quantity < 0) ? "text-danger-ink" : "text-ink")}>{signed(m, unit)}</td>
                                    <td className="px-4 py-2 text-end tabular-nums text-ink-2">{formatQuantity(m.balanceAfter, unit)}</td>
                                    <td className="px-4 py-2 text-end tabular-nums text-ink-2">{m.unitCost === undefined ? "-" : formatMoney(m.unitCost)}</td>
                                    <td className="px-4 py-2 text-ink-2">
                                        {m.vendor && <p>{m.vendor.name}</p>}
                                        {m.workOrder && (
                                            <Link href={`/work-orders/${m.workOrder.id}`} className="font-mono text-primary-600 hover:underline">
                                                {m.workOrder.woNumber}
                                            </Link>
                                        )}
                                        {m.reference && <p className="font-mono text-caption">{m.reference}</p>}
                                        {m.note && <p className="text-caption text-ink-3">{m.note}</p>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </SectionCard>
    );
}
