"use client";
/**
 * File: features/settings/components/secrets-card.tsx
 * Purpose: Keys of an external service (Step 44, core): the page only knows "set", "not set" or "needs re-entry" — a saved key is never shown
 *          again. "Needs re-entry" = the server's encryption key (INTEGRATIONS_KEY) is missing or was changed.
 */
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import Badge, { type BadgeTone } from "@/components/ui/badge";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { removeSecret, saveSecret } from "../actions";
import type { SecretInfo, SecretStatus } from "../types";

const LABEL: Record<SecretStatus, string> = { set: "Set", "not-set": "Not set", "needs-reentry": "Needs re-entry" };
const TONE: Record<SecretStatus, BadgeTone> = { set: "success", "not-set": "neutral", "needs-reentry": "danger" };

export default function SecretsCard({ secrets, canEdit, description }: { secrets: SecretInfo[]; canEdit: boolean; description: string }) {
    return (
        <SectionCard icon={KeyRound} title="Keys" description={description}>
            <ul className="divide-y divide-border">
                {secrets.map((s) => (
                    <SecretRow key={s.name} secret={s} canEdit={canEdit} />
                ))}
            </ul>
            <p className="mt-4 text-caption text-ink-3">Keys are stored encrypted and never shown again.</p>
        </SectionCard>
    );
}

function SecretRow({ secret, canEdit }: { secret: SecretInfo; canEdit: boolean }) {
    const [editing, setEditing] = useState(false);
    const [value, setValue] = useState("");
    const { pending, error, run } = useAction();
    const close = () => {
        setEditing(false);
        setValue("");
    };
    return (
        <li className="space-y-3 py-4 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-3">
                <div>
                    <p className="font-medium text-ink">{secret.label}</p>
                    {secret.updatedAt && (
                        <p className="text-caption text-ink-3">
                            <FormattedDate value={secret.updatedAt} time /> · {secret.updatedByName}
                        </p>
                    )}
                </div>
                <Badge tone={TONE[secret.status]} dot>
                    {LABEL[secret.status]}
                </Badge>
                {canEdit && !editing && (
                    <span className="ms-auto flex gap-2">
                        <button type="button" onClick={() => setEditing(true)} className="h-8 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg">
                            {secret.status === "not-set" ? "Enter" : "Replace"}
                        </button>
                        {secret.status !== "not-set" && (
                            <button type="button" disabled={pending} onClick={() => run(() => removeSecret(secret.name))} className="h-8 rounded-control border border-border px-3 text-small font-medium text-danger hover:bg-danger-soft">
                                Remove
                            </button>
                        )}
                    </span>
                )}
            </div>
            {secret.status === "needs-reentry" && <p className="text-small text-danger-ink">The server&apos;s encryption key changed, so this key can&apos;t be read any more. Please enter it again.</p>}
            {editing && (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        run(() => saveSecret(secret.name, value.trim()), close);
                    }}
                    className="flex flex-wrap gap-2"
                >
                    <input type="password" autoComplete="off" aria-label={secret.label} value={value} onChange={(e) => setValue(e.target.value)} className={cn(inputClass, "h-10 flex-1")} />
                    <button type="submit" disabled={pending || value.trim().length < 8} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white disabled:opacity-60">
                        {pending && <Loader2 className="size-4 animate-spin" />} Save
                    </button>
                    <button type="button" onClick={close} className="h-10 rounded-control border border-border px-5 font-medium text-ink-2">
                        Cancel
                    </button>
                </form>
            )}
            {error && <p role="alert" className="text-small text-danger">{error}</p>}
        </li>
    );
}
