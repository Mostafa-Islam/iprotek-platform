"use client";
/**
 * File: features/privileges/components/partner-view.tsx
 * Purpose: One partner for the office (Step 44): details and logo, the page link for its staff (shown ONCE — a new one stops the old one),
 *          its offers (add / edit / picture / delete) and the latest uses.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, History, Link2, Loader2, Pencil, Plus, Store, TicketPercent, Trash2 } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { formatDate } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { deleteOffer, deletePartner, newPartnerLink, saveOffer, uploadOfferImage, uploadPartnerLogo } from "../actions";
import { offerImageUrl, partnerLogoUrl } from "../paths";
import { offerFormSchema, toOfferPayload, toOfferValues, type OfferFormValues } from "../schema";
import { CATEGORY_LABEL } from "../tones";
import type { Offer, PartnerDetail } from "../types";
import PartnerForm from "./partner-form";
import { Chips, PictureButton, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./parts";

type Can = { create: boolean; edit: boolean; delete: boolean };
type TierOption = { id: string; name: string };

export default function PartnerView({ partner, tiers, today, can }: { partner: PartnerDetail; tiers: TierOption[]; today: string; can: Can }) {
    const router = useRouter();
    const [editing, setEditing] = useState(false);
    const [offer, setOffer] = useState<Offer | "new" | null>(null);
    const [removing, setRemoving] = useState<Offer | "partner" | null>(null);
    const { pending, error, setError, run } = useAction();

    return (
        <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
                {/* ---------- Details ---------- */}
                <SectionCard icon={Store} title={partner.name} description={`${partner.code} · ${CATEGORY_LABEL[partner.category]}`}>
                    <div className="flex flex-col gap-6 sm:flex-row">
                        {/* eslint-disable-next-line @next/next/no-img-element -- private, proxied image */}
                        {partner.hasLogo && <img src={partnerLogoUrl(partner.id, partner.updatedAt)} alt="" className="size-28 rounded-control border border-border object-contain" />}
                        <div className="flex-1">
                            <InfoGrid>
                                <InfoItem label="Arabic name" value={partner.nameAr ? <span dir="rtl">{partner.nameAr}</span> : undefined} />
                                <InfoItem label="Status" value={<Badge tone={partner.status === "ACTIVE" ? "success" : "neutral"}>{partner.status === "ACTIVE" ? "Active" : "Inactive"}</Badge>} />
                                <InfoItem label="Contact" value={[partner.contactName, partner.contactPhone, partner.contactEmail].filter(Boolean).join(" · ") || undefined} />
                                <InfoItem label="Address" value={partner.address ?? undefined} />
                                <InfoItem label="Active dates" value={`${formatDate(partner.startsOn)} – ${partner.endsOn ? formatDate(partner.endsOn) : "open"}`} />
                            </InfoGrid>
                        </div>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                        {can.edit && (
                            <>
                                <button type="button" onClick={() => setEditing(true)} className={cn(SECONDARY_BUTTON, "h-8 px-3 text-small")}>
                                    <Pencil className="size-4" /> Edit
                                </button>
                                <PictureButton label={partner.hasLogo ? "Replace logo" : "Add logo"} upload={(form) => uploadPartnerLogo(partner.id, form)} />
                            </>
                        )}
                        {can.delete && (
                            <button type="button" onClick={() => (setError(null), setRemoving("partner"))} className={cn(SECONDARY_BUTTON, "h-8 px-3 text-small text-danger")}>
                                <Trash2 className="size-4" /> Delete
                            </button>
                        )}
                    </div>
                </SectionCard>

                {/* ---------- Offers ---------- */}
                <SectionCard icon={TicketPercent} title="Offers" description="Residents see the running offers of their tier next to their card">
                    {can.create && (
                        <button type="button" onClick={() => setOffer("new")} className={cn(PRIMARY_BUTTON, "mb-4")}>
                            <Plus className="size-4" /> Add Offer
                        </button>
                    )}
                    {partner.offers.length === 0 ? (
                        <p className="text-small text-ink-3">No offers yet.</p>
                    ) : (
                        <ul className="space-y-3">
                            {partner.offers.map((o) => (
                                <li key={o.id} className="flex gap-4 rounded-control border border-border p-4">
                                    {/* eslint-disable-next-line @next/next/no-img-element -- private, proxied image */}
                                    {o.hasImage && <img src={offerImageUrl(o.id, o.updatedAt)} alt="" className="size-20 rounded-control object-cover" />}
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="font-semibold text-ink">{o.title}</p>
                                            <Badge tone="primary">{o.discountText}</Badge>
                                            {o.status === "INACTIVE" ? <Badge>Inactive</Badge> : o.endsOn && o.endsOn < today ? <Badge tone="warning">Over</Badge> : null}
                                        </div>
                                        <p className="text-small text-ink-2">{o.description}</p>
                                        <p className="text-caption text-ink-3">
                                            {o.tiers.map((t) => t.name).join(", ") || "Every tier"} · {formatDate(o.startsOn)} – {o.endsOn ? formatDate(o.endsOn) : "open"} · {o.maxPerResident ? `at most ${o.maxPerResident} per resident` : "no limit"} · used {o.redemptions} time(s)
                                        </p>
                                        {can.edit && <PictureButton label={o.hasImage ? "Replace picture" : "Add picture"} upload={(form) => uploadOfferImage(o.id, form)} />}
                                    </div>
                                    <RowMenu
                                        items={[
                                            { label: "Edit", icon: Pencil, hidden: !can.edit, onSelect: () => setOffer(o) },
                                            { label: "Delete", icon: Trash2, danger: true, hidden: !can.delete, onSelect: () => (setError(null), setRemoving(o)) },
                                        ]}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            </div>

            <div className="space-y-6">
                <PartnerLink id={partner.id} hasLink={partner.hasLink} madeAt={partner.redeemTokenAt} canEdit={can.edit} />
                {/* ---------- Latest uses: card numbers only, names stay on the cards page ---------- */}
                <SectionCard icon={History} title="Latest uses">
                    {partner.latest.length === 0 ? (
                        <p className="text-small text-ink-3">Nobody used an offer yet.</p>
                    ) : (
                        <ul className="space-y-3">
                            {partner.latest.slice(0, 15).map((r) => (
                                <li key={r.id} className="text-small">
                                    <p className="font-medium text-ink">{r.offerTitle}</p>
                                    <p className="text-caption text-ink-3">
                                        {r.cardCode} · {r.tierName} · <FormattedDate value={r.at} time />
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            </div>

            {/* ---------- Dialogs ---------- */}
            <Modal open={editing} onClose={() => setEditing(false)} icon={Store} title="Edit Partner" className="max-w-2xl">
                <PartnerForm partner={partner} today={today} onClose={() => setEditing(false)} />
            </Modal>
            <Modal open={offer !== null} onClose={() => setOffer(null)} icon={TicketPercent} title={offer === "new" ? "Add Offer" : "Edit Offer"} className="max-w-2xl">
                {offer && <OfferForm partnerId={partner.id} offer={offer === "new" ? undefined : offer} tiers={tiers} today={today} onClose={() => setOffer(null)} />}
            </Modal>
            <ConfirmDialog
                open={removing !== null}
                title={removing === "partner" ? `Delete ${partner.name}?` : `Delete "${removing?.title ?? ""}"?`}
                message="Something that was used can't be deleted — make it inactive instead."
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onClose={() => setRemoving(null)}
                onConfirm={() => {
                    if (removing === "partner") run(() => deletePartner(partner.id), () => router.push("/privileges?tab=partners"));
                    else if (removing) run(() => deleteOffer(removing.id), () => setRemoving(null));
                }}
            />
        </div>
    );
}

// The link of the partner's page. The API keeps only a hash, so it can be copied only right after it was made
function PartnerLink({ id, hasLink, madeAt, canEdit }: { id: string; hasLink: boolean; madeAt: string | null; canEdit: boolean }) {
    const [url, setUrl] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [asking, setAsking] = useState(false);
    const { pending, error, run } = useAction();
    const make = () => run(() => newPartnerLink(id), (d) => (setUrl(d.url), setCopied(false), setAsking(false)));

    return (
        <SectionCard icon={Link2} title="Page for the partner's staff" description="They scan or type the card and confirm the offer — no login">
            {url ? (
                <div className="space-y-3">
                    <p className="rounded-control border border-warning-line bg-warning-soft p-3 text-small text-warning-ink">Copy it now and send it to the partner — it is shown only once.</p>
                    <p dir="ltr" className="rounded-control border border-border bg-bg p-2 text-caption break-all text-ink-2">{url}</p>
                    <button type="button" onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true))} className={SECONDARY_BUTTON}>
                        {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy link"}
                    </button>
                </div>
            ) : (
                <div className="space-y-3 text-small text-ink-2">
                    <p>{hasLink && madeAt ? <>The link works since <FormattedDate value={madeAt} />. It can&apos;t be shown again.</> : "No link yet."}</p>
                    {canEdit && (
                        <button type="button" disabled={pending} onClick={() => (hasLink ? setAsking(true) : make())} className={SECONDARY_BUTTON}>
                            {pending && <Loader2 className="size-4 animate-spin" />} {hasLink ? "Make a new link" : "Make the link"}
                        </button>
                    )}
                    {error && !asking && <p className="text-danger">{error}</p>}
                </div>
            )}
            <ConfirmDialog open={asking} title="Make a new link?" message="The old link stops working at once. Send the new one to the partner." confirmLabel="New link" pending={pending} error={error} onClose={() => setAsking(false)} onConfirm={make} />
        </SectionCard>
    );
}

function OfferForm({ partnerId, offer, tiers, today, onClose }: { partnerId: string; offer?: Offer; tiers: TierOption[]; today: string; onClose: () => void }) {
    const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<OfferFormValues>({ resolver: zodResolver(offerFormSchema), mode: "onTouched", defaultValues: toOfferValues(offer, today) });
    const onSubmit = async (v: OfferFormValues) => {
        const result = await saveOffer(partnerId, offer?.id, toOfferPayload(v));
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };
    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="grid flex-1 content-start gap-4 overflow-y-auto p-6 sm:grid-cols-2">
                <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                    <input id="title" {...register("title")} placeholder="e.g. Breakfast for two" aria-invalid={!!errors.title} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Arabic title" htmlFor="titleAr" error={errors.titleAr?.message}>
                    <input id="titleAr" dir="rtl" {...register("titleAr")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Discount" htmlFor="discountText" required error={errors.discountText?.message}>
                    <input id="discountText" {...register("discountText")} placeholder="20% off" aria-invalid={!!errors.discountText} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Uses per resident" htmlFor="maxPerResident" error={errors.maxPerResident?.message} hint="Empty = no limit">
                    <input id="maxPerResident" inputMode="numeric" {...register("maxPerResident")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="First day" htmlFor="startsOn" required error={errors.startsOn?.message}>
                    <input id="startsOn" type="date" {...register("startsOn")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Last day" htmlFor="endsOn" error={errors.endsOn?.message} hint="Empty = no end">
                    <input id="endsOn" type="date" {...register("endsOn")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Description" htmlFor="description" required error={errors.description?.message} className="sm:col-span-2">
                    <textarea id="description" rows={3} {...register("description")} aria-invalid={!!errors.description} className={cn(inputClass, "py-2")} />
                </Field>
                <Field label="Terms" htmlFor="terms" error={errors.terms?.message} className="sm:col-span-2">
                    <textarea id="terms" rows={2} {...register("terms")} className={cn(inputClass, "py-2")} />
                </Field>
                <Field label="For the tiers" hint="None chosen = every tier" className="sm:col-span-2">
                    <Controller control={control} name="tierIds" render={({ field }) => <Chips value={field.value} onChange={field.onChange} options={tiers.map((t) => ({ value: t.id, label: t.name }))} />} />
                </Field>
                <Field label="Status" htmlFor="status">
                    <select id="status" {...register("status")} className={cn(inputClass, "h-10")}>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                    </select>
                </Field>
            </div>
            <DialogFooter label={offer ? "Save Changes" : "Add Offer"} pending={isSubmitting} error={errors.root?.message} onClose={onClose} />
        </form>
    );
}
