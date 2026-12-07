"use client";
/**
 * File: features/auth/components/portal-access-form.tsx
 * Purpose: "Give portal access" form, shared by staff and residents — choose the role of the person's
 *          login (Technician for staff, Requester for residents is preselected). The login name is the
 *          person's email; the API creates a PENDING login and returns an activation link (or re-activates
 *          an old login without a link). The caller passes its own Server Action as "grant".
 */
import { useState, useTransition } from "react";
import { KeyRound, Loader2, Mail } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import type { PortalRoleOption } from "../portal";

type PortalAccessFormProps = {
    person: { name: string; email?: string; label: string }; // label: "staff member" / "resident"
    roles: PortalRoleOption[];
    defaultRole: string; // role name preselected, e.g. "Technician"
    roleHint: string;
    grant: (roleId: string) => Promise<{ ok: true; data: { activationUrl: string | null } } | { ok: false; error: string }>;
    onCancel: () => void;
    onDone: (activationUrl: string | null) => void; // null = re-activated, no link needed
};

export default function PortalAccessForm({ person, roles, defaultRole, roleHint, grant, onCancel, onDone }: PortalAccessFormProps) {
    const [roleId, setRoleId] = useState(roles.find((r) => r.name === defaultRole)?.id ?? roles[0]?.id ?? "");
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // The API's message (e.g. "Add an email to this resident first") shows in the footer
    const submit = () =>
        startTransition(async () => {
            setError(null);
            const result = await grant(roleId);
            if (!result.ok) return setError(result.error);
            onDone(result.data.activationUrl);
        });

    return (
        <div className="flex flex-col">
            <div className="space-y-5 p-6">
                {/* Login name = the person's email */}
                <Field label="Login (email)" htmlFor="portalEmail" hint={person.email ? `The ${person.label} signs in with this email` : `Add an email to this ${person.label} first (Edit)`}>
                    <div className="relative">
                        <Mail className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                        <input id="portalEmail" value={person.email ?? "No email"} readOnly className={cn(inputClass, "h-10 cursor-not-allowed bg-bg ps-9 text-ink-3")} />
                    </div>
                </Field>

                <Field label="Role" htmlFor="portalRole" required hint={roleHint}>
                    <select id="portalRole" value={roleId} onChange={(e) => setRoleId(e.target.value)} className={cn(inputClass, "h-10")}>
                        {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.name}
                            </option>
                        ))}
                    </select>
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {error && <p role="alert" className="me-auto text-small font-medium text-danger">{error}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={submit}
                    disabled={pending || !roleId}
                    className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                    Give Access
                </button>
            </div>
        </div>
    );
}
