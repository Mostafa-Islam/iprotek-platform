"use client";
/**
 * File: features/privileges/components/cards-table.tsx
 * Purpose: Residents' privilege cards for the office (Step 44): search, tier and state filters; "Give a card"; ⋯ renew, new QR code
 *          (older ones stop working), end with a reason; "Update automatic cards" runs the tier rules now.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, CreditCard, Loader2, Plus, QrCode, RefreshCw, Search, XCircle } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import DialogFooter from "@/components/ui/dialog-footer";
import FilterSelect from "@/components/ui/filter-select";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { formatDate } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { endCard, giveCard, newCardQr, refreshCards, renewCard } from "../actions";
import { CARD_STATE_LABEL, CARD_STATE_OPTIONS, CARD_STATE_TONE } from "../tones";
import type { Card, PrivilegeOptions } from "../types";
import { PRIMARY_BUTTON, ReasonDialog, SECONDARY_BUTTON, TierChip } from "./parts";

const col = columnHelper<Card>();
type Step = { kind: "end" | "renew" | "qr"; card: Card };

export default function CardsTable({ data, truncated, options, canEdit }: { data: Card[]; truncated: boolean; options: PrivilegeOptions; canEdit: boolean }) {
    const [search, setSearch] = useState("");
    const [tierId, setTierId] = useState("");
    const [state, setState] = useState("");
    const [giving, setGiving] = useState(false);
    const [step, setStep] = useState<Step | null>(null);
    const [note, setNote] = useState<string | null>(null);
    const { pending, error, setError, run } = useAction();

    const tiers = useMemo(() => [...new Map(data.map((c) => [c.tierId, c.tierName]))].map(([value, label]) => ({ value, label })), [data]);
    const rows = useMemo(() => {
        const text = search.trim().toLowerCase();
        return data.filter((c) => (!tierId || c.tierId === tierId) && (state ? c.state === state : c.state !== "ended") && (!text || [c.code, c.residentName, c.unitNumber, c.buildingName ?? ""].some((v) => v.toLowerCase().includes(text))));
    }, [data, search, tierId, state]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("code", { header: ({ column }) => <ColumnHeader column={column} title="Card" />, cell: ({ getValue }) => <span className="font-medium text-ink">{getValue()}</span>, meta: { className: "w-32" } }),
                col.accessor("residentName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Resident" />,
                    cell: ({ row: { original: c } }) => (
                        <div>
                            {c.residentId ? (
                                <Link href={`/users/${c.residentId}`} className="font-semibold text-ink hover:text-primary-600 hover:underline">
                                    {c.residentName}
                                </Link>
                            ) : (
                                <span className="font-semibold text-ink-2">{c.residentName}</span>
                            )}
                            <p className="text-caption text-ink-3">{[c.unitNumber, c.buildingName].filter(Boolean).join(" · ")}</p>
                        </div>
                    ),
                }),
                col.accessor("tierName", { header: ({ column }) => <ColumnHeader column={column} title="Tier" />, cell: ({ row: { original: c } }) => <TierChip name={c.tierName} color={c.tierColor} />, meta: { className: "w-32" } }),
                col.accessor("source", { header: ({ column }) => <ColumnHeader column={column} title="Given" />, cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue() === "AUTO" ? "Automatic" : "By hand"}</span>, meta: { className: "w-28" } }),
                col.accessor("validUntil", { header: ({ column }) => <ColumnHeader column={column} title="Valid until" />, cell: ({ getValue }) => <span className="text-small text-ink-2">{formatDate(getValue())}</span>, meta: { className: "w-32" } }),
                col.accessor("state", {
                    header: ({ column }) => <ColumnHeader column={column} title="State" />,
                    cell: ({ row: { original: c } }) => (
                        <div>
                            <Badge tone={CARD_STATE_TONE[c.state]} dot>
                                {CARD_STATE_LABEL[c.state]}
                            </Badge>
                            {c.endReason && <p className="mt-1 text-caption text-ink-3">{c.endReason}</p>}
                        </div>
                    ),
                    meta: { className: "w-36" },
                }),
                col.display({
                    id: "actions",
                    cell: ({ row: { original: card } }) =>
                        canEdit && card.state !== "ended" ? (
                            <RowMenu
                                items={[
                                    { label: "Change the last day", icon: CalendarClock, onSelect: () => setStep({ kind: "renew", card }) },
                                    { label: "New QR code", icon: QrCode, onSelect: () => (setError(null), setStep({ kind: "qr", card })) },
                                    { label: "End the card", icon: XCircle, danger: true, onSelect: () => setStep({ kind: "end", card }) },
                                ]}
                            />
                        ) : null,
                    meta: { className: "w-12" },
                }),
            ]),
        [canEdit, setError],
    );

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search cards" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search card, resident, unit" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Tiers" value={tierId} options={tiers} onChange={setTierId} />
                <FilterSelect label="Current cards" value={state} options={CARD_STATE_OPTIONS} onChange={setState} />
                {canEdit && (
                    <div className="ms-auto flex items-center gap-2">
                        {note && <span className="text-small text-ink-3">{note}</span>}
                        <button type="button" disabled={pending} onClick={() => run(refreshCards, (d) => setNote(d.changed ? `${d.changed} card(s) changed` : "Everything is up to date"))} className={SECONDARY_BUTTON}>
                            {pending && !step ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Update automatic cards
                        </button>
                        <button type="button" onClick={() => setGiving(true)} className={PRIMARY_BUTTON}>
                            <Plus className="size-4" /> Give a Card
                        </button>
                    </div>
                )}
            </div>

            <DataTable columns={columns} data={rows} getRowId={(c) => c.id} emptyState={<p className="text-small">No cards match. Add tiers first, then give cards or let the rules do it.</p>} />
            {truncated && <p className="mt-2 text-caption text-ink-3">Showing the newest 500 cards.</p>}

            {/* ---------- Dialogs ---------- */}
            <Modal open={giving} onClose={() => setGiving(false)} icon={CreditCard} title="Give a Card" description="Replaces the resident's current card" className="max-w-lg">
                <GiveForm options={options} onClose={() => setGiving(false)} />
            </Modal>
            {step?.kind === "end" && <ReasonDialog icon={XCircle} title={`End card ${step.card.code}?`} text={`${step.card.residentName} can't use it any more. The automatic rules won't give it back — you can give a new one by hand.`} label="End Card" onSubmit={(reason) => endCard(step.card.id, reason)} onClose={() => setStep(null)} />}
            <Modal open={step?.kind === "renew"} onClose={() => setStep(null)} icon={CalendarClock} title={`Last day of ${step?.card.code ?? ""}`} className="max-w-md">
                {step && <RenewForm card={step.card} onClose={() => setStep(null)} />}
            </Modal>
            <ConfirmDialog open={step?.kind === "qr"} title="Make a new QR code?" message="Use it for a lost phone or a shared screenshot. Every code shown before stops working; the app shows the new one by itself." confirmLabel="New QR code" pending={pending} error={error} onClose={() => setStep(null)} onConfirm={() => step && run(() => newCardQr(step.card.id), () => setStep(null))} />
        </>
    );
}

function GiveForm({ options, onClose }: { options: PrivilegeOptions; onClose: () => void }) {
    const [residentId, setResidentId] = useState("");
    const [tierId, setTierId] = useState("");
    const [validUntil, setValidUntil] = useState("");
    const { pending, error, run } = useAction();
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => giveCard({ residentId, tierId, validUntil: validUntil || null }), onClose);
            }}
        >
            <div className="space-y-4 p-6">
                <Field label="Resident" htmlFor="residentId" required>
                    <select id="residentId" value={residentId} onChange={(e) => setResidentId(e.target.value)} className={cn(inputClass, "h-10")}>
                        <option value="">Choose…</option>
                        {options.residents.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.unitNumber} — {r.name}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Tier" htmlFor="tierId" required>
                    <select id="tierId" value={tierId} onChange={(e) => setTierId(e.target.value)} className={cn(inputClass, "h-10")}>
                        <option value="">Choose…</option>
                        {options.tiers.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.name}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Last day" htmlFor="validUntil" hint="Empty = the tier's usual length">
                    <input id="validUntil" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <DialogFooter label="Give Card" pending={pending} error={error} disabled={!residentId || !tierId} onClose={onClose} />
        </form>
    );
}

function RenewForm({ card, onClose }: { card: Card; onClose: () => void }) {
    const [validUntil, setValidUntil] = useState(card.validUntil);
    const { pending, error, run } = useAction();
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => renewCard(card.id, validUntil), onClose);
            }}
        >
            <div className="p-6">
                <Field label="Valid until (last day included)" htmlFor="until" required>
                    <input id="until" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <DialogFooter label="Save" pending={pending} error={error} disabled={!validUntil} onClose={onClose} />
        </form>
    );
}
