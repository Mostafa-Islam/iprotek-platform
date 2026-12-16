"use client";
/**
 * File: features/communication/components/parts.tsx
 * Purpose: Small parts shared by the module's office pages (Step 42): ActionDialog (a confirm box for actions that aren't a delete —
 *          publish, send, schedule…), FormFooter (API error, Cancel, Save), AddButton ("New …" + the form in a modal; after saving
 *          it opens the new draft's page), AudienceCard (who a saved record is for).
 */
import { useRouter } from "next/navigation";
import { Loader2, Plus, UsersRound, type LucideIcon } from "lucide-react";
import Modal from "@/components/ui/modal";
import SectionCard from "@/components/ui/section-card";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import type { Audience } from "../types";

export const PRIMARY_BUTTON = "inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60";
export const SECONDARY_BUTTON = "inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg disabled:opacity-60";

type ActionDialogProps = {
    open: boolean;
    icon: LucideIcon;
    title: string;
    confirmLabel: string;
    pending: boolean;
    error: string | null;
    disabled?: boolean; // something is still missing in "children"
    onConfirm: () => void;
    onClose: () => void;
    children: React.ReactNode;
};

export function ActionDialog({ open, icon, title, confirmLabel, pending, error, disabled, onConfirm, onClose, children }: ActionDialogProps) {
    return (
        <Modal open={open} onClose={onClose} className="max-w-lg" icon={icon} title={title}>
            <div className="space-y-4 p-6">
                <div className="space-y-3 text-small text-ink-2">{children}</div>
                <FormFooter error={error} pending={pending} disabled={disabled} label={confirmLabel} onCancel={onClose} onSave={onConfirm} />
            </div>
        </Modal>
    );
}

// onSave given = a normal button; otherwise it submits the form around it
export function FormFooter({ error, pending, disabled, label, onCancel, onSave }: { error?: string | null; pending: boolean; disabled?: boolean; label: string; onCancel: () => void; onSave?: () => void }) {
    return (
        <div className="flex flex-wrap items-center justify-end gap-2">
            {error && (
                <p role="alert" className="me-auto text-small font-medium text-danger">
                    {error}
                </p>
            )}
            <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
                Cancel
            </button>
            <button type={onSave ? "button" : "submit"} onClick={onSave} disabled={pending || disabled} className={PRIMARY_BUTTON}>
                {pending && <Loader2 className="size-4 animate-spin" />}
                {label}
            </button>
        </div>
    );
}

type AddButtonProps = {
    label: string;
    description: string;
    icon: LucideIcon;
    basePath: string; // "/announcements" → the new draft's page
    defaultOpen: boolean; // ?new=1 (dashboard quick action)
    form: (props: { onCancel: () => void; onSaved: (id: string) => void }) => React.ReactNode;
};

export function AddButton({ label, description, icon, basePath, defaultOpen, form }: AddButtonProps) {
    const router = useRouter();
    const { open, show, close } = useOpenFromUrl(defaultOpen);
    return (
        <>
            <button type="button" onClick={show} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" /> {label}
            </button>
            {/* Mounts only while open → always starts empty */}
            <Modal open={open} onClose={close} className="max-w-3xl" icon={icon} title={label} description={description}>
                {open && form({ onCancel: close, onSaved: (id) => router.push(`${basePath}/${id}`) })}
            </Modal>
        </>
    );
}

export function AudienceCard({ audience, note }: { audience: Audience; note: string }) {
    return (
        <SectionCard icon={UsersRound} title="Who it is for" description={note}>
            <p className="font-medium text-ink">{audience.label}</p>
            {audience.targets.length > 2 && (
                <ul className="mt-3 flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                    {audience.targets.map((t) => (
                        <li key={`${t.buildingId}-${t.levelId}-${t.unitId}`} className="rounded-full border border-border bg-bg px-3 py-1 text-caption text-ink-2">
                            {t.label}
                        </li>
                    ))}
                </ul>
            )}
        </SectionCard>
    );
}
