/**
 * File: features/privileges/components/my-offers.tsx
 * Purpose: The running offers a resident's card may use (Step 44, server component): partner, discount, last day, how often used.
 */
import { MapPin, Phone, Store, TicketPercent } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import { pick } from "@/i18n";
import { getT } from "@/i18n/server";
import { formatDateIn } from "@/lib/format";
import { myOfferImageUrl, myPartnerLogoUrl } from "../paths";
import type { MyOffer } from "../types";

export default async function MyOffers({ offers }: { offers: MyOffer[] }) {
    const { t, locale } = await getT();
    if (offers.length === 0) return <EmptyState icon={TicketPercent} title={t("card.noOffers")} description={t("card.noOffersText")} />;
    return (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {offers.map((o) => (
                <li key={o.id} className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
                    {/* eslint-disable-next-line @next/next/no-img-element -- private, proxied image */}
                    {o.hasImage && <img src={myOfferImageUrl(o.id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />}
                    <div className="space-y-3 p-5">
                        <div className="flex items-center gap-3">
                            {o.partner.hasLogo ? (
                                // eslint-disable-next-line @next/next/no-img-element -- private, proxied image
                                <img src={myPartnerLogoUrl(o.partner.id)} alt="" loading="lazy" className="size-10 rounded-control border border-border object-contain" />
                            ) : (
                                <span className="grid size-10 place-items-center rounded-control bg-primary-50 text-primary-600">
                                    <Store className="size-5" />
                                </span>
                            )}
                            <div>
                                <p className="font-semibold text-ink">{pick(locale, o.partner.name, o.partner.nameAr)}</p>
                                <p className="text-caption text-ink-3">{t(`card.category.${o.partner.category}`)}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-ink">{pick(locale, o.title, o.titleAr)}</p>
                            <Badge tone="primary">{o.discountText}</Badge>
                        </div>
                        <p dir="auto" className="text-small whitespace-pre-line text-ink-2">{o.description}</p>
                        {o.terms && (
                            <details className="text-caption text-ink-3">
                                <summary className="cursor-pointer">{t("card.terms")}</summary>
                                <p dir="auto" className="mt-1 whitespace-pre-line">{o.terms}</p>
                            </details>
                        )}
                        {o.partner.address && (
                            <p className="flex items-start gap-2 text-caption text-ink-3">
                                <MapPin className="mt-0.5 size-3.5 shrink-0" /> {o.partner.address}
                            </p>
                        )}
                        {o.partner.phone && (
                            <a href={`tel:${o.partner.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-caption text-primary-700">
                                <Phone className="size-3.5" /> <span dir="ltr">{o.partner.phone}</span>
                            </a>
                        )}
                        <div className="flex flex-wrap gap-2">
                            {o.endsOn && <Badge>{t("card.until", { date: formatDateIn(locale, o.endsOn) })}</Badge>}
                            {o.usedUp ? <Badge tone="warning">{t("card.usedUp")}</Badge> : o.maxPerResident !== null && <Badge tone="success">{t("card.used", { used: o.used, max: o.maxPerResident })}</Badge>}
                        </div>
                    </div>
                </li>
            ))}
        </ul>
    );
}
