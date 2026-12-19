"use client";
/**
 * File: features/settings/components/resident-app-card.tsx
 * Purpose: Settings → Resident App (Step 44): colour and icon of the installed app, with a small preview. The name is the company's display
 *          name. A phone takes a new icon only when the app is installed again.
 */
import { useRef, useState } from "react";
import { Loader2, Smartphone, Trash2, Upload } from "lucide-react";
import Field from "@/components/ui/form/field";
import SectionCard from "@/components/ui/section-card";
import { DEFAULT_COLOR, isReadable } from "@/features/resident-app/app-look";
import { useAction } from "@/lib/use-action";
import { removeAppIcon, saveAppColor, uploadAppIcon } from "../actions";

export type AppLook = { key: string; color: string | null; hasIcon: boolean; version: string | null };

const BUTTON = "inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg disabled:opacity-60";

export default function ResidentAppCard({ look, name, canEdit }: { look: AppLook; name: string; canEdit: boolean }) {
    const [color, setColor] = useState(look.color ?? DEFAULT_COLOR);
    const input = useRef<HTMLInputElement>(null);
    const { pending, error, run } = useAction();
    const readable = isReadable(color);
    return (
        <SectionCard icon={Smartphone} title="Look of the app" description="Residents open the portal on their phone and add it to the home screen">
            <div className="flex flex-col gap-8 sm:flex-row">
                {/* Preview */}
                <div className="w-28 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element -- small preview */}
                    <img src={look.hasIcon ? `/api/app/${look.key}/icon?v=${look.version}` : "/images/app-192.png"} alt="" className="mx-auto size-20 rounded-[20px] border border-border object-cover shadow-card" />
                    <p className="mt-2 truncate text-caption text-ink-2">{name}</p>
                </div>
                <div className="flex-1 space-y-5">
                    <Field label="Colour" htmlFor="appColor" error={readable ? undefined : "Too light for white text — choose a darker colour"} hint="Buttons, links and the top of the app">
                        <div className="flex flex-wrap items-center gap-2">
                            <input id="appColor" type="color" value={color} disabled={!canEdit} onChange={(e) => setColor(e.target.value)} className="h-10 w-20 rounded-control border border-border bg-surface p-1" />
                            <span className="rounded-control px-4 py-2 text-small font-medium text-white" style={{ backgroundColor: color }}>
                                Button
                            </span>
                            {canEdit && (
                                <>
                                    <button type="button" disabled={pending || !readable || color === (look.color ?? DEFAULT_COLOR)} onClick={() => run(() => saveAppColor(color))} className={BUTTON}>
                                        Save colour
                                    </button>
                                    {look.color && (
                                        <button type="button" disabled={pending} onClick={() => run(() => saveAppColor(null), () => setColor(DEFAULT_COLOR))} className={BUTTON}>
                                            Use iProtek blue
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    </Field>
                    <Field label="Icon" hint="Square PNG, 192 × 192 to 1024 × 1024 pixels, best 512 × 512">
                        {canEdit && (
                            <div className="flex flex-wrap gap-2">
                                <input
                                    ref={input}
                                    type="file"
                                    accept="image/png"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        e.target.value = "";
                                        if (!file) return;
                                        const form = new FormData();
                                        form.append("file", file, file.name);
                                        run(() => uploadAppIcon(form));
                                    }}
                                />
                                <button type="button" disabled={pending} onClick={() => input.current?.click()} className={BUTTON}>
                                    {pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} {look.hasIcon ? "Replace icon" : "Upload icon"}
                                </button>
                                {look.hasIcon && (
                                    <button type="button" disabled={pending} onClick={() => run(removeAppIcon)} className={BUTTON}>
                                        <Trash2 className="size-4" /> Remove
                                    </button>
                                )}
                            </div>
                        )}
                    </Field>
                    {error && <p role="alert" className="text-small text-danger">{error}</p>}
                </div>
            </div>
        </SectionCard>
    );
}
