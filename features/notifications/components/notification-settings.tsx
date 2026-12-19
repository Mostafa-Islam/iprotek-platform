"use client";
/**
 * File: features/notifications/components/notification-settings.tsx
 * Purpose: "Notification settings" (Step 44): push on this phone, which news by push / WhatsApp / email, my devices.
 *          The in-app bell always has everything. iPhone: push works only after the app was added to the home screen.
 */
import { useState, useSyncExternalStore } from "react";
import { BellRing, Loader2, Smartphone } from "lucide-react";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import Switch from "@/components/ui/form/switch";
import { useT } from "@/i18n/provider";
import { useAction } from "@/lib/use-action";
import { saveChoices, subscribePush, unsubscribePush } from "../actions";
import { currentSubscription, pushSupport, subscribeBrowser } from "../push-browser";
import type { NotificationSettings as Settings, TypeChoice } from "../types";

// What this browser can do; null while the server renders
const useSupport = () => useSyncExternalStore(() => () => undefined, pushSupport, () => null);

export default function NotificationSettings({ settings }: { settings: Settings }) {
    const t = useT();
    const support = useSupport();
    const [types, setTypes] = useState(settings.types);
    const [saved, setSaved] = useState(false);
    const { pending, error, setError, run } = useAction();

    const change = (type: string, channel: "push" | "whatsapp" | "email", on: boolean) => {
        const next: TypeChoice[] = types.map((x) => (x.type === type ? { ...x, [channel]: on } : x));
        setTypes(next);
        setSaved(false);
        run(() => saveChoices(next), () => setSaved(true));
    };

    const enablePush = () =>
        run(async () => {
            const result = await subscribeBrowser(settings.pushKey!);
            return result.ok ? subscribePush(result.subscription) : { ok: false as const, error: t(result.reason === "denied" ? "push.denied" : "push.failed") };
        });
    const disablePush = () =>
        run(async () => {
            const subscription = await currentSubscription();
            if (!subscription) return { ok: true as const, data: null };
            const result = await unsubscribePush({ endpoint: subscription.endpoint });
            if (result.ok) await subscription.unsubscribe();
            return result;
        });

    return (
        <div className="max-w-2xl space-y-6">
            {/* ---------- Push on this device ---------- */}
            <SectionCard icon={Smartphone} title={t("push.title")} description={t("push.text")}>
                {settings.pushKey === null || support === "none" ? (
                    <p className="text-small text-ink-3">{t("push.unavailable")}</p>
                ) : support === "install-first" ? (
                    <p className="text-small text-ink-2">{t("push.iphone")}</p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={pending} onClick={() => (setError(null), enablePush())} className="inline-flex h-11 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                            {pending ? <Loader2 className="size-4 animate-spin" /> : <BellRing className="size-4" />} {t("push.on")}
                        </button>
                        {settings.devices.length > 0 && (
                            <button type="button" disabled={pending} onClick={disablePush} className="h-11 rounded-control border border-border px-5 font-medium text-ink-2">
                                {t("push.off")}
                            </button>
                        )}
                    </div>
                )}
                {settings.devices.length > 0 && (
                    <ul className="mt-4 divide-y divide-border text-small">
                        {settings.devices.map((d) => (
                            <li key={d.id} className="flex items-center justify-between gap-3 py-2">
                                <span>
                                    <span dir="ltr" className="font-medium text-ink">{d.device}</span>
                                    <span className="block text-caption text-ink-3"><FormattedDate value={d.createdAt} /></span>
                                </span>
                                <button type="button" disabled={pending} onClick={() => run(() => unsubscribePush({ id: d.id }))} className="text-small font-medium text-danger">
                                    {t("push.remove")}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </SectionCard>

            {/* ---------- Which news where ---------- */}
            <SectionCard icon={BellRing} title={t("notify.choose")} description={t("notify.chooseText")}>
                <ul className="divide-y divide-border">
                    {types.map((x) => (
                        <li key={x.type} className="space-y-3 py-4 first:pt-0 last:pb-0">
                            <p className="font-medium text-ink">{t(`notify.type.${x.type}`)}</p>
                            <div className="flex flex-wrap gap-x-6 gap-y-2">
                                <Switch checked={x.push} onChange={(on) => change(x.type, "push", on)} label={t("notify.push")} />
                                {x.canWhatsapp && <Switch checked={x.whatsapp} onChange={(on) => change(x.type, "whatsapp", on)} label="WhatsApp" />}
                                {x.canEmail && <Switch checked={x.email} onChange={(on) => change(x.type, "email", on)} label={t("notify.email")} />}
                            </div>
                        </li>
                    ))}
                </ul>
                {saved && !pending && <p role="status" className="mt-3 text-small text-success-ink">{t("settings.saved")}</p>}
            </SectionCard>
            {error && (
                <p role="alert" className="rounded-control border border-danger-line bg-danger-soft p-3 text-small text-danger-ink">
                    {error}
                </p>
            )}
        </div>
    );
}
