/**
 * File: app/redeem/[token]/page.tsx
 * URL: /redeem/<partner token>
 * Purpose: The page of a partner's staff (Step 44), WITHOUT a login (proxy.ts lets it through): scan or type a privilege card and confirm an
 *          offer. The long token of the link is the only key; a link that doesn't work shows one neutral message.
 */
import { Suspense } from "react";
import type { Metadata } from "next";
import { Link2Off, PauseCircle } from "lucide-react";
import { openRedeemPage } from "@/features/privileges/actions";
import RedeemPanel from "@/features/privileges/components/redeem-panel";

// Not in search engines, and the token never goes to another site
export const metadata: Metadata = { title: "Privilege card", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function RedeemPage({ params }: PageProps<"/redeem/[token]">) {
    return (
        <main className="grid min-h-screen place-items-start justify-center bg-bg p-4 sm:place-items-center">
            <div className="w-full max-w-md rounded-hero border border-border bg-surface p-6 shadow-card">
                <Suspense fallback={<div className="h-64 animate-pulse rounded-card bg-border" />}>
                    <Content params={params} />
                </Suspense>
            </div>
        </main>
    );
}

async function Content({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;
    const page = await openRedeemPage(token);
    if (!page.ok) return <Note icon={Link2Off} title="This link doesn't work" text={page.error} />;
    const { partnerName, companyName, hasLogo, active } = page.data;
    return (
        <>
            <header className="mb-6 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- proxied image */}
                {hasLogo && <img src={`/api/redeem/${encodeURIComponent(token)}/logo`} alt="" className="mx-auto mb-3 size-20 rounded-control object-contain" />}
                <h1 className="text-h2 font-bold text-ink">{partnerName}</h1>
                <p className="text-small text-ink-3">Privilege cards of {companyName}</p>
            </header>
            {active ? <RedeemPanel token={token} /> : <Note icon={PauseCircle} title="Not active now" text="The offers of this partner aren't running today." />}
        </>
    );
}

function Note({ icon: Icon, title, text }: { icon: typeof Link2Off; title: string; text: string }) {
    return (
        <div className="py-8 text-center">
            <Icon className="mx-auto mb-3 size-12 text-ink-3" />
            <p className="font-semibold text-ink">{title}</p>
            <p className="mt-1 text-small text-ink-3">{text}</p>
        </div>
    );
}
