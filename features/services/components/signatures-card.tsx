"use client";
/**
 * File: features/services/components/signatures-card.tsx
 * Purpose: The two signatures of a move-in / move-out form (Step 43): who signed and when, "Sign" (name + drawing on this screen) and
 *          "Clear signatures" while the form is open (then it can be edited again; audited). The second signature closes the form.
 */
import { useState } from "react";
import { Eraser, PenLine } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import SignaturePad from "@/components/ui/signature-pad";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { clearSignatures, signInspection } from "../actions";
import { signatureUrl } from "../paths";
import type { Inspection, Party } from "../types";

const PARTIES: { party: Party; label: string }[] = [
    { party: "STAFF", label: "Staff member" },
    { party: "RESIDENT", label: "Resident" },
];

type SignaturesCardProps = { form: Inspection; canSign: boolean; blocked?: string | null; staffName?: string };

export default function SignaturesCard({ form, canSign, blocked, staffName = "" }: SignaturesCardProps) {
    const [signing, setSigning] = useState<Party | null>(null);
    const [clearing, setClearing] = useState(false);
    const { pending, error, run } = useAction();
    const open = form.status === "OPEN";

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2">
                {PARTIES.map(({ party, label }) => {
                    const s = form.signatures.find((x) => x.party === party);
                    return (
                        <div key={party} className="rounded-control border border-border p-4">
                            <p className="text-caption text-ink-3">{label}</p>
                            {s ? (
                                <>
                                    {/* The time in the URL: a new signature after "Clear" is a new picture */}
                                    {/* eslint-disable-next-line @next/next/no-img-element -- personal data: proxied with no-store, never through next/image */}
                                    <img src={`${signatureUrl(form.id, party)}?at=${encodeURIComponent(s.signedAt)}`} alt={`Signature of ${s.name}`} className="my-2 h-20 w-full rounded-control bg-white object-contain" />
                                    <p className="font-medium text-ink">{s.name}</p>
                                    <p className="text-caption text-ink-3">
                                        <FormattedDate value={s.signedAt} time />
                                    </p>
                                </>
                            ) : open && canSign ? (
                                <button type="button" disabled={!!blocked} onClick={() => setSigning(party)} className="mt-3 inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                                    <PenLine className="size-4" /> Sign
                                </button>
                            ) : (
                                <p className="mt-2 text-small text-ink-2">{form.status === "UNSIGNED" ? `Did not sign: ${form.closeReason}` : "Not signed"}</p>
                            )}
                        </div>
                    );
                })}
            </div>
            {open && canSign && blocked && form.signatures.length < 2 && <p className="mt-3 text-small text-warning-ink">{blocked}</p>}
            {open && canSign && form.signatures.length > 0 && (
                <button type="button" onClick={() => setClearing(true)} className="mt-4 inline-flex h-9 items-center gap-2 rounded-control border border-border px-4 text-small font-medium text-ink-2 hover:bg-bg">
                    <Eraser className="size-4" /> Clear signatures and edit
                </button>
            )}

            <Modal open={!!signing} onClose={() => setSigning(null)} className="max-w-2xl" icon={PenLine} title={signing === "STAFF" ? "Staff member signs" : "Resident signs"} description={`${form.code} · ${form.unitNumber}`}>
                {signing && <SignForm form={form} party={signing} defaultName={signing === "STAFF" ? staffName : form.residentName} onClose={() => setSigning(null)} />}
            </Modal>
            <ConfirmDialog
                open={clearing}
                title="Clear signatures"
                message="The form can be edited again, and everybody has to sign again. This is kept in the audit log."
                confirmLabel="Clear signatures"
                pending={pending}
                error={error}
                onConfirm={() => run(() => clearSignatures(form.id), () => setClearing(false))}
                onClose={() => setClearing(false)}
            />
        </>
    );
}

function SignForm({ form, party, defaultName, onClose }: { form: Inspection; party: Party; defaultName: string; onClose: () => void }) {
    const [name, setName] = useState(defaultName);
    const [drawing, setDrawing] = useState<File | null>(null);
    const { pending, error, run } = useAction();
    const last = form.signatures.length === 1;

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData();
                data.append("file", drawing!);
                run(() => signInspection(form.id, party, name.trim(), data), onClose);
            }}
        >
            <div className="space-y-4 p-6">
                <Field label="Name" htmlFor="name" required>
                    <input id="name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className={cn(inputClass, "h-10")} />
                </Field>
                <SignaturePad label={`Signature of ${name}`} onChange={setDrawing} />
                <p className="text-caption text-ink-3">{last ? "This is the second signature: the form is then locked for good and the PDF is made." : "After this signature the form can't be changed, unless the signatures are cleared."}</p>
            </div>
            <DialogFooter label={last ? "Sign and close the form" : "Sign"} pending={pending} error={error} disabled={!drawing || name.trim().length < 2} onClose={onClose} />
        </form>
    );
}
