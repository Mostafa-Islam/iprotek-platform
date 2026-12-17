"use client";
/**
 * File: features/services/components/service-cards.tsx
 * Purpose: The service catalogue for the office (Step 43): "Add service" and one card per service — image, price, length, hours, rules,
 *          buildings — with ⋯ edit, image, requests, activate / deactivate, delete (only without requests). A service that is also
 *          offered outside the user's buildings is read-only.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Clock, ConciergeBell, ImageIcon, ImageOff, MapPin, Pencil, Plus, Power, Trash2, Upload } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DialogFooter from "@/components/ui/dialog-footer";
import EmptyState from "@/components/ui/empty-state";
import FileDrop from "@/components/ui/form/file-drop";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { useAction } from "@/lib/use-action";
import { deleteService, removeServiceImage, saveService, uploadServiceImage } from "../actions";
import { serviceImageUrl } from "../paths";
import { toServicePayload, toServiceValues } from "../schema";
import { CATEGORY_ICON, CATEGORY_LABEL, durationText, hoursText, priceText } from "../tones";
import type { Service, ServiceFormOptions } from "../types";
import ServiceForm from "./service-form";

type Can = { create: boolean; edit: boolean; delete: boolean };
type Dialog = { kind: "form" | "image" | "delete"; service?: Service };

export default function ServiceCards({ services, options, can }: { services: Service[]; options: ServiceFormOptions; can: Can }) {
    const router = useRouter();
    const [dialog, setDialog] = useState<Dialog | null>(null);
    const { pending, error, setError, run } = useAction();
    const close = () => (setError(null), setDialog(null));
    const open = (d: Dialog) => (setError(null), setDialog(d));
    const service = dialog?.service;

    const toggle = (s: Service) => run(() => saveService(s.id, toServicePayload({ ...toServiceValues(s, true), status: s.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" })));

    return (
        <>
            {can.create && (
                <div className="mb-4 flex justify-end">
                    <button type="button" onClick={() => open({ kind: "form" })} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                        <Plus className="size-4" /> Add service
                    </button>
                </div>
            )}
            {error && !dialog && <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink">{error}</p>}

            {services.length === 0 ? (
                <EmptyState icon={ConciergeBell} title="No services yet" description="Add what residents can order: cleaning, car wash and more." />
            ) : (
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {services.map((s) => {
                        const Icon = CATEGORY_ICON[s.category];
                        const active = s.status === "ACTIVE";
                        const edit = can.edit && s.canEdit;
                        return (
                            <li key={s.id} className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
                                {s.hasImage ? (
                                    // The browser may keep the image a day; the "v" changes when it is replaced
                                    // eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly)
                                    <img src={serviceImageUrl(s.id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                                ) : (
                                    <div className="grid aspect-video place-items-center bg-primary-50 text-primary-600">
                                        <Icon className="size-12" aria-hidden />
                                    </div>
                                )}
                                <div className="space-y-3 p-5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-h3 font-semibold text-ink">{s.name}</p>
                                            <p className="text-caption text-ink-3">
                                                <span className="font-mono">{s.code}</span> · {CATEGORY_LABEL[s.category]}
                                            </p>
                                        </div>
                                        <RowMenu
                                            items={[
                                                { label: "Edit", icon: Pencil, onSelect: () => open({ kind: "form", service: s }), hidden: !edit },
                                                { label: s.hasImage ? "Change image" : "Add image", icon: ImageIcon, onSelect: () => open({ kind: "image", service: s }), hidden: !edit },
                                                { label: "Remove image", icon: ImageOff, onSelect: () => run(() => removeServiceImage(s.id)), hidden: !edit || !s.hasImage },
                                                { label: `Requests (${s.requestCount})`, icon: ClipboardList, onSelect: () => router.push(`/service-requests?serviceId=${s.id}`) },
                                                { label: active ? "Deactivate (no new orders)" : "Activate", icon: Power, onSelect: () => toggle(s), hidden: !edit },
                                                { label: "Delete", icon: Trash2, danger: true, onSelect: () => open({ kind: "delete", service: s }), hidden: !can.delete || !s.canEdit },
                                            ]}
                                        />
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Badge tone={s.price === null ? "success" : "primary"}>{priceText(s.price)}</Badge>
                                        <Badge>{durationText(s.durationMinutes)}</Badge>
                                        <Badge>{s.capacity} at a time</Badge>
                                        {s.requiresApproval && <Badge tone="warning">Needs approval</Badge>}
                                        {!active && <Badge tone="danger">Inactive</Badge>}
                                    </div>
                                    <p className="flex items-start gap-2 text-small text-ink-2">
                                        <Clock className="mt-0.5 size-4 shrink-0 text-ink-3" /> {hoursText(s.openingHours)}
                                    </p>
                                    <p className="flex items-start gap-2 text-small text-ink-2">
                                        <MapPin className="mt-0.5 size-4 shrink-0 text-ink-3" /> {s.buildings.length ? s.buildings.map((b) => b.name).join(", ") : "Every building"}
                                    </p>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            <Modal open={dialog?.kind === "form"} onClose={close} className="max-w-3xl" icon={ConciergeBell} title={service ? "Edit Service" : "Add Service"} description={service?.code}>
                {dialog?.kind === "form" && <ServiceForm options={options} service={service} onClose={close} />}
            </Modal>
            <Modal open={dialog?.kind === "image"} onClose={close} className="max-w-lg" icon={ImageIcon} title="Image" description={service?.name}>
                {dialog?.kind === "image" && service && <ImageForm id={service.id} onClose={close} />}
            </Modal>
            <ConfirmDialog
                open={dialog?.kind === "delete"}
                title="Delete service"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{service?.name}</span>? A service with requests can&apos;t be deleted — deactivate it instead.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => service && run(() => deleteService(service.id), close)}
                onClose={close}
            />
        </>
    );
}

// One image: JPG / PNG / WebP, 5 MB
function ImageForm({ id, onClose }: { id: string; onClose: () => void }) {
    const [files, setFiles] = useState<File[]>([]);
    const { pending, error, setError, run } = useAction();

    const choose = (next: File[]) => {
        setFiles(next);
        setError(uploadProblem(next, { kinds: ["image"], maxMb: { image: 5 }, maxCount: 1, already: 0, countLabel: "image per service" }));
    };

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData();
                form.append("file", files[0]);
                run(() => uploadServiceImage(id, form), onClose);
            }}
        >
            <div className="p-6">
                <FileDrop icon={Upload} title="Choose an image" hint="JPG, PNG or WebP, at most 5 MB" accept={acceptFor(["image"])} value={files} onChange={choose} multiple={false} />
            </div>
            <DialogFooter label="Save image" pending={pending} error={error} disabled={files.length === 0 || !!error} onClose={onClose} />
        </form>
    );
}
