"use client";
/**
 * File: features/auth/components/activation-link-modal.tsx
 * Purpose: Shows a one-time activation link with a Copy button.
 *          Shared by admins ("Add Admin", "Resend activation link") and staff ("Give portal access")
 *          — it lives in auth so those core features don't import each other.
 */
import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import Modal from "@/components/ui/modal";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";

// Who the link is for + the link itself; null = modal closed
export type ActivationLink = { name: string; email: string; url: string };

type ActivationLinkModalProps = {
    link: ActivationLink | null;
    title?: string;
    onClose: () => void;
};

export default function ActivationLinkModal({ link, title = "Admin created", onClose }: ActivationLinkModalProps) {
    const [copied, setCopied] = useState(false);

    // Copy the link to the clipboard and show "Copied" for 2 seconds
    const copy = async () => {
        if (!link) return;
        await navigator.clipboard.writeText(link.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <Modal open={!!link} onClose={onClose} className="max-w-lg" icon={Link2} title={title} description="Send this link so they can set their password">
            {link && (
                <div className="space-y-4 p-6">
                    <p className="text-small text-ink-2">
                        <span className="font-semibold text-ink">{link.name}</span> ({link.email}) stays <span className="font-semibold text-warning-ink">Pending</span> until they open
                        this link and choose a password. The link works for 7 days and is shown only once.
                    </p>

                    {/* Read-only link + copy button */}
                    <div className="flex gap-2">
                        <input readOnly value={link.url} onFocus={(e) => e.target.select()} className={cn(inputClass, "h-10 font-mono text-small")} />
                        <button type="button" onClick={copy} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                            {copied ? "Copied" : "Copy"}
                        </button>
                    </div>

                    <div className="flex justify-end">
                        <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                            Done
                        </button>
                    </div>
                </div>
            )}
        </Modal>
    );
}