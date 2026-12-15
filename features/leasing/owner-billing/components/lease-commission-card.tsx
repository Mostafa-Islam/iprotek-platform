"use client";
/**
 * File: features/leasing/owner-billing/components/lease-commission-card.tsx
 * Purpose: "Agent commission" card of a tenant lease (Step 40): the agent and the agreed terms, "Set the agent" while the lease is
 *          DRAFT / SIGNED (leasing.edit), and — after the activation, with owner-billing.view — the commission with its steps.
 */
import { useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import Badge from "@/components/ui/badge";
import { formatMoney } from "@/lib/format";
import StepDialog, { SMALL_BUTTON, type Step } from "../../rent/components/step-dialog";
import type { ContractDetail, LeasingFormOptions } from "../../types";
import { setLeaseAgent } from "../actions";
import { BASIS_LABEL, BASIS_OPTIONS, COMMISSION_STATUS_LABEL, COMMISSION_STATUS_TONE, PAYER_LABEL, PAYER_OPTIONS } from "../tones";
import type { Commission, CommissionBasis, CommissionPayer, OwnerBillingCan } from "../types";
import CommissionActions from "./commission-actions";

type LeaseCommissionCardProps = {
    contract: ContractDetail;
    commission?: Commission; // only with owner-billing.view
    options?: LeasingFormOptions; // given = the agent can still change
    today: string;
    can: OwnerBillingCan;
};

export default function LeaseCommissionCard({ contract: c, commission, options, today, can }: LeaseCommissionCardProps) {
    const [step, setStep] = useState<Step | null>(null);
    const agents = options?.parties.filter((p) => p.isAgent || p.id === c.agent?.id) ?? [];

    const agentStep = (o: LeasingFormOptions): Step => ({
        title: "Agent and commission",
        summary: c.code,
        text: "The commission is made when the lease is activated. No agent = no commission. Agents are parties marked “Agent / broker” (Owners & Tenants).",
        fields: [
            { name: "agent", label: "Agent", type: "select", value: c.agent?.id ?? "", options: agents.map((a) => ({ value: a.id, label: `${a.code} · ${a.name}` })) },
            { name: "basis", label: "Commission", type: "select", required: true, value: c.commissionBasis ?? o.defaults.commissionBasis, options: BASIS_OPTIONS },
            { name: "value", label: "Months or %", type: "money", required: true, value: String(c.commissionValue ?? o.defaults.commissionValue), hint: "0.5 = half a month of rent" },
            { name: "payer", label: "Paid by", type: "select", required: true, value: c.commissionPayer ?? o.defaults.commissionPayer, options: PAYER_OPTIONS, hint: "Owner = billed on their next invoice" },
        ],
        confirmLabel: "Save",
        run: (v) => setLeaseAgent(c.id, v.agent ? { agentPartyId: v.agent, commissionBasis: v.basis as CommissionBasis, commissionValue: Number(v.value), commissionPayer: v.payer as CommissionPayer } : { agentPartyId: null }),
    });

    return (
        <div className="space-y-3 text-small">
            {c.agent ? (
                <dl className="space-y-2">
                    <div className="flex justify-between gap-3">
                        <dt className="text-ink-3">Agent</dt>
                        <dd className="text-end font-medium">
                            <Link href={`/leasing/parties/${c.agent.id}`} className="text-primary-600 hover:underline">
                                {c.agent.name}
                            </Link>
                        </dd>
                    </div>
                    {c.commissionBasis && (
                        <div className="flex justify-between gap-3">
                            <dt className="text-ink-3">Agreed</dt>
                            <dd className="text-end font-medium text-ink">
                                {c.commissionValue} · {BASIS_LABEL[c.commissionBasis]}
                            </dd>
                        </div>
                    )}
                    {c.commissionPayer && (
                        <div className="flex justify-between gap-3">
                            <dt className="text-ink-3">Paid by</dt>
                            <dd className="text-end font-medium text-ink">{PAYER_LABEL[c.commissionPayer]}</dd>
                        </div>
                    )}
                </dl>
            ) : (
                <p className="text-ink-3">No agent on this lease.</p>
            )}

            {/* ---------- The commission (after the activation) ---------- */}
            {commission && (
                <div className="flex items-center justify-between gap-3 rounded-control border border-border px-3 py-2">
                    <div>
                        <p className="font-semibold text-ink">{formatMoney(commission.amount)}</p>
                        <p className="font-mono text-caption text-ink-3">
                            {commission.code}
                            {commission.invoice && ` · ${commission.invoice.code}`}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge tone={COMMISSION_STATUS_TONE[commission.status]} dot>
                            {COMMISSION_STATUS_LABEL[commission.status]}
                        </Badge>
                        <CommissionActions commission={commission} today={today} can={can} />
                    </div>
                </div>
            )}

            {options && (
                <button type="button" onClick={() => setStep(agentStep(options))} className={SMALL_BUTTON}>
                    <Pencil className="size-4" /> {c.agent ? "Change" : "Set the agent"}
                </button>
            )}
            <StepDialog step={step} onClose={() => setStep(null)} />
        </div>
    );
}
