/**
 * File: features/communication/components/resident-welcome.tsx
 * Purpose: The residents' "Welcome" home (Step 42), shown on /dashboard instead of the office banner: company logo, greeting with their
 *          name and unit, link to Messages (unread count), the current announcements (pinned first) and the next events. Their
 *          other widgets (My requests, My bookings) follow below it on the dashboard.
 */
import Link from "next/link";
import { Inbox } from "lucide-react";
import { COMMUNITY_LOGO_URL } from "../paths";
import type { MyCommunity } from "../types";
import MyAnnouncementCard from "./my-announcement-card";
import MyEventCard from "./my-event-card";
import { Tx } from "@/i18n/tx";

export default function ResidentWelcome({ home, canAnswer }: { home: MyCommunity; canAnswer: boolean }) {
    const { resident, announcements, events, unreadMessages } = home;
    if (!resident) return null;
    return (
        <div className="space-y-6">
            {/* ---------- Banner: logo, greeting, messages ---------- */}
            <section className="flex flex-wrap items-center gap-5 rounded-hero bg-linear-to-br from-primary-600 to-primary-500 p-6 text-white shadow-card sm:p-8">
                {home.hasLogo && (
                    // eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly)
                    <img src={COMMUNITY_LOGO_URL} alt={home.companyName} className="h-16 max-w-40 rounded-control bg-white object-contain p-2" />
                )}
                <div className="min-w-0 flex-1">
                    <p className="font-medium text-white/80">{home.companyName}</p>
                    <h1 className="text-h1 font-bold sm:text-display"><Tx>Welcome, {resident.name}</Tx></h1>
                    <p className="mt-1 text-white/80">
                        {resident.unitNumber} · {resident.buildingName}
                    </p>
                </div>
                <Link href="/messages" className="inline-flex h-10 items-center gap-2 rounded-control px-4 font-medium ring-1 ring-white/30 hover:bg-white/10">
                    <Inbox className="size-5" /> <Tx>Messages</Tx>
                    {unreadMessages > 0 && <span className="rounded-full bg-white px-2 text-caption font-bold text-primary-700"><Tx>{unreadMessages} new</Tx></span>}
                </Link>
            </section>

            {/* ---------- Announcements ---------- */}
            <section>
                <h2 className="mb-3 text-h3 font-semibold text-ink"><Tx>Announcements</Tx></h2>
                {announcements.length === 0 ? (
                    <p className="text-small text-ink-3"><Tx>Nothing new at the moment.</Tx></p>
                ) : (
                    <div className="grid items-start gap-4 lg:grid-cols-2">
                        {announcements.map((a) => (
                            <MyAnnouncementCard key={a.id} announcement={a} />
                        ))}
                    </div>
                )}
            </section>

            {/* ---------- Upcoming events ---------- */}
            {events.length > 0 && (
                <section>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-h3 font-semibold text-ink"><Tx>Upcoming events</Tx></h2>
                        <Link href="/my-events" className="text-small font-medium text-primary-600 hover:underline">
                            <Tx>All events</Tx>
                        </Link>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {events.map((e) => (
                            <MyEventCard key={e.id} event={e} canAnswer={canAnswer} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
