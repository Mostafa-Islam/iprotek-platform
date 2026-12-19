/**
 * File: features/privileges/components/privilege-card.tsx
 * Purpose: A resident's own card in the app (Step 44, server component): tier colour, name, unit, last day, the QR (a signed token made when
 *          the page opens, 24 hours) and the code of the day for typing. The QR is drawn on the server; its text never goes to the browser.
 */
import { CreditCard } from "lucide-react";
import QrCode from "@/components/ui/qr-code";
import { pick } from "@/i18n";
import { getT } from "@/i18n/server";
import { formatDateIn } from "@/lib/format";
import { textOn } from "../tones";
import type { MyCard } from "../types";

export default async function PrivilegeCard({ card }: { card: MyCard }) {
    const { t, locale } = await getT();
    const until = formatDateIn(locale, card.validUntil);
    return (
        <div className="mx-auto w-full max-w-md space-y-4">
            <section className="overflow-hidden rounded-hero shadow-pop" style={{ backgroundColor: card.tierColor, color: textOn(card.tierColor) }}>
                <div className="space-y-5 p-6">
                    <div className="flex items-center justify-between">
                        <p className="font-semibold">{card.companyName}</p>
                        <CreditCard className="size-6" aria-hidden />
                    </div>
                    <p className="text-h1 font-bold">{pick(locale, card.tierName, card.tierNameAr)}</p>
                    <div>
                        <p dir="auto" className="text-h3 font-semibold">{card.name}</p>
                        <p className="text-small">
                            {t("card.unit", { unit: card.unitNumber })} · {card.buildingName}
                        </p>
                    </div>
                    <div className="flex items-end justify-between text-small">
                        <span dir="ltr" className="font-mono tracking-wider">{card.code}</span>
                        <span>{card.valid ? t("card.validUntil", { date: until }) : t("card.expired")}</span>
                    </div>
                </div>
                {card.token && (
                    <div className="bg-white p-6 text-center text-[#111827]">
                        <QrCode value={card.token} title={card.code} className="mx-auto w-full max-w-60" />
                        <p className="mt-4 text-small">{t("card.dayCode")}</p>
                        <p dir="ltr" className="font-mono text-h1 font-bold tracking-[0.2em]">{card.dayCode?.replace(/(\d{3})(\d{3})/, "$1 $2")}</p>
                        <p className="mt-1 text-caption">{t("card.dayCodeHint")}</p>
                    </div>
                )}
            </section>
            {!card.valid && <p className="rounded-control border border-warning-line bg-warning-soft p-3 text-small text-warning-ink">{t("card.expiredText", { date: until })}</p>}
            <section className="rounded-card border border-border bg-surface p-5 shadow-card">
                <h2 className="font-semibold text-ink">{t("card.benefits")}</h2>
                <p dir="auto" className="mt-2 text-small whitespace-pre-line text-ink-2">{card.benefits}</p>
            </section>
        </div>
    );
}
