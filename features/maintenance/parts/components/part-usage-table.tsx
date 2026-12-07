/**
 * File: features/maintenance/parts/components/part-usage-table.tsx
 * Purpose: "Parts used on work orders" list — on a part page (showPart = false) and on an asset's Parts tab
 *          (showPart = true): work order (link + status), part, store, used / returned, cost (frozen at issue),
 *          who issued it and when. The rows are already limited to the user's work-order scope by the API.
 */
import Link from "next/link";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import { WO_STATUS_LABEL, WO_STATUS_TONE } from "../../work-orders/tones";
import { formatQuantity } from "../tones";
import type { PartUsageLine } from "../types";

export default function PartUsageTable({ lines, showPart = false }: { lines: PartUsageLine[]; showPart?: boolean }) {
    if (lines.length === 0) return <p className="text-ink-3">No parts issued on work orders yet.</p>;
    const total = lines.reduce((sum, l) => sum + l.cost, 0);

    return (
        <div className="overflow-x-auto rounded-card border border-border bg-surface">
            <table className="w-full text-small">
                <thead className="bg-bg text-caption text-ink-3">
                    <tr>
                        <th className="px-4 py-2 text-start font-medium">Work order</th>
                        {showPart && <th className="px-4 py-2 text-start font-medium">Part</th>}
                        <th className="px-4 py-2 text-start font-medium">Store</th>
                        <th className="px-4 py-2 text-end font-medium">Used</th>
                        <th className="px-4 py-2 text-end font-medium">Cost</th>
                        <th className="px-4 py-2 text-start font-medium">Issued</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {lines.map((l) => (
                        <tr key={l.id} className="align-top">
                            <td className="px-4 py-2">
                                <Link href={`/work-orders/${l.workOrder.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                    {l.workOrder.woNumber}
                                </Link>
                                <p className="max-w-56 truncate text-caption text-ink-3">{l.workOrder.title}</p>
                                <Badge tone={WO_STATUS_TONE[l.workOrder.status]} dot>
                                    {WO_STATUS_LABEL[l.workOrder.status]}
                                </Badge>
                            </td>
                            {showPart && (
                                <td className="px-4 py-2">
                                    <Link href={`/parts/${l.part.id}`} className="text-primary-600 hover:underline">
                                        <span className="font-mono">{l.part.partCode}</span> — {l.part.name}
                                    </Link>
                                </td>
                            )}
                            <td className="px-4 py-2">{l.storeName}</td>
                            <td className="px-4 py-2 text-end tabular-nums">
                                {formatQuantity(l.quantity - l.returnedQuantity, l.part.unit)}
                                {l.returnedQuantity > 0 && <p className="text-caption text-ink-3">{formatQuantity(l.returnedQuantity, l.part.unit)} returned</p>}
                            </td>
                            <td className="px-4 py-2 text-end tabular-nums">
                                {formatMoney(l.cost)}
                                <p className="text-caption text-ink-3">@ {formatMoney(l.unitCost)}</p>
                            </td>
                            <td className="px-4 py-2 whitespace-nowrap">
                                <FormattedDate value={l.issuedAt} />
                                <p className="text-caption text-ink-3">{l.issuedByName}</p>
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot className="border-t border-border bg-bg/60">
                    <tr>
                        <td colSpan={showPart ? 4 : 3} className="px-4 py-2 text-end font-medium text-ink-2">
                            Total parts cost
                        </td>
                        <td className="px-4 py-2 text-end font-semibold tabular-nums text-ink">{formatMoney(total)}</td>
                        <td />
                    </tr>
                </tfoot>
            </table>
        </div>
    );
}
