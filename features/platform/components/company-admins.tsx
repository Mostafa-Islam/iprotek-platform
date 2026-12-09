"use client";
/**
 * File: features/platform/components/company-admins.tsx
 * Purpose: Admin logins of one company (not staff / resident portal logins): name, email, role, status, last
 *          login. A pending admin gets "New activation link" (7 days, shown once in the shared ActivationLinkModal)
 *          when the platform user may edit companies — emails aren't sent yet.
 */
import { useState, useTransition } from "react";
import { Link2, Loader2, UserCog } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import ActivationLinkModal, { type ActivationLink } from "@/features/auth/components/activation-link-modal";
import { newAdminLink } from "../actions";
import { ADMIN_STATUS_LABEL, ADMIN_STATUS_TONE } from "../tones";
import type { CompanyAdmin } from "../types";

export default function CompanyAdmins({ companyId, admins, canEdit }: { companyId: string; admins: CompanyAdmin[]; canEdit: boolean }) {
    const [link, setLink] = useState<ActivationLink | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [, startTransition] = useTransition();

    // New link for one pending admin
    const resend = (admin: CompanyAdmin) =>
        startTransition(async () => {
            setBusy(admin.id);
            setError(null);
            const result = await newAdminLink(companyId, admin.id);
            setBusy(null);
            if (!result.ok) return setError(result.error);
            setLink({ name: admin.name, email: admin.email, url: result.data.url });
        });

    if (admins.length === 0) return <EmptyState icon={UserCog} title="No admins" description="This company has no admin logins." />;

    return (
        <>
            {error && <p role="alert" className="mb-3 text-small font-medium text-danger">{error}</p>}
            <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
                <table className="w-full text-start text-body">
                    <thead className="bg-bg text-small text-ink-3">
                        <tr>
                            <th className="px-4 py-3 text-start font-medium">Admin</th>
                            <th className="px-4 py-3 text-start font-medium">Role</th>
                            <th className="px-4 py-3 text-start font-medium">Status</th>
                            <th className="px-4 py-3 text-start font-medium">Last login</th>
                            <th className="px-4 py-3" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {admins.map((a) => (
                            <tr key={a.id}>
                                <td className="px-4 py-3">
                                    <p className="font-semibold text-ink">{a.name}</p>
                                    <p className="text-caption text-ink-3">{a.email}</p>
                                </td>
                                <td className="px-4 py-3 text-ink-2">{a.roleName ?? "-"}</td>
                                <td className="px-4 py-3">
                                    <Badge tone={ADMIN_STATUS_TONE[a.status]} dot>
                                        {ADMIN_STATUS_LABEL[a.status]}
                                    </Badge>
                                </td>
                                <td className="px-4 py-3 text-small text-ink-2">{a.lastLoginAt ? <FormattedDate value={a.lastLoginAt} time /> : "Never"}</td>
                                <td className="px-4 py-3 text-end">
                                    {canEdit && a.status === "PENDING" && (
                                        <button type="button" onClick={() => resend(a)} disabled={busy === a.id} className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg disabled:opacity-60">
                                            {busy === a.id ? <Loader2 className="size-3.5 animate-spin" /> : <Link2 className="size-3.5" />}
                                            New activation link
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <ActivationLinkModal link={link} title="New activation link" onClose={() => setLink(null)} />
        </>
    );
}
