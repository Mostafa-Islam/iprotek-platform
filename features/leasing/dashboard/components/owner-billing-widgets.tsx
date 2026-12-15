/**
 * File: features/leasing/dashboard/components/owner-billing-widgets.tsx
 * Purpose: Owner billing widgets of the home dashboard (Step 40, owner-billing.view; async server components, each in its own
 *          <Suspense> on the page). They read the cached GET /leasing-dashboard and render nothing when their section is
 *          missing. Every number links to the list filtered the same way by the API:
 *          - "Owner invoices to issue" (= /owner-invoices?view=to-issue)
 *          - "Unpaid owner invoices"   (= /owner-invoices?view=unpaid)
 *          - "Commissions to pay"      (= /commissions?view=due)
 */
import { BadgeCheck, FileClock, Handshake, ReceiptText, type LucideIcon } from "lucide-react";
import { TopList, WidgetCard, WidgetEmpty } from "@/features/dashboard/components/widget-card";
import type { TopRow } from "@/features/dashboard/types";
import { formatDate, formatMoney } from "@/lib/format";
import { COMMISSION_STATUS_LABEL, COMMISSION_STATUS_TONE } from "../../owner-billing/tones";
import { getLeasingDashboard } from "../data";
import type { OwnerInvoiceSection } from "../types";

const viewAll = (href: string, total: number) => ({ href, label: `View all (${total})` });

// Both invoice widgets: the same rows, another list
function InvoicesCard({ section, title, icon, href, caption, empty, accent }: { section: OwnerInvoiceSection; title: string; icon: LucideIcon; href: string; caption: string; empty: string; accent: "primary" | "warning" }) {
    const rows = section.top.map(
        (i): TopRow => ({
            key: i.id,
            href: `/owner-invoices/${i.id}`,
            primary: `${i.ownerName} · ${formatMoney(i.balance)}`,
            secondary: `${i.code} · ${i.buildingName} · ${formatDate(i.periodStart)} → ${formatDate(i.periodEnd)}`,
        }),
    );
    return (
        <WidgetCard title={title} icon={icon} iconTone={accent} viewAll={viewAll(href, section.count)}>
            {section.count > 0 && (
                <p className="mb-3 text-small text-ink-2">
                    {formatMoney(section.total)} {caption}
                </p>
            )}
            <TopList accent={accent} rows={rows} empty={<WidgetEmpty icon={BadgeCheck} tone="success">{empty}</WidgetEmpty>} />
        </WidgetCard>
    );
}

export async function InvoicesToIssueWidget() {
    const section = (await getLeasingDashboard())?.invoicesToIssue;
    if (!section) return null;
    return <InvoicesCard section={section} title="Owner invoices to issue" icon={FileClock} href="/owner-invoices?view=to-issue" caption="in drafts" empty="No draft is waiting." accent="primary" />;
}

export async function UnpaidOwnerInvoicesWidget() {
    const section = (await getLeasingDashboard())?.unpaidOwnerInvoices;
    if (!section) return null;
    return <InvoicesCard section={section} title="Unpaid owner invoices" icon={ReceiptText} href="/owner-invoices?view=unpaid" caption="still to pay by the owners" empty="Every owner invoice is paid." accent="warning" />;
}

export async function CommissionsDueWidget() {
    const section = (await getLeasingDashboard())?.commissionsDue;
    if (!section) return null;
    const rows = section.top.map(
        (c): TopRow => ({
            key: c.id,
            href: `/contracts/${c.contractId}`,
            primary: `${c.agentName} · ${formatMoney(c.amount)}`,
            secondary: `${c.code} · ${c.contractCode}`,
            badge: { label: COMMISSION_STATUS_LABEL[c.status], tone: COMMISSION_STATUS_TONE[c.status] },
        }),
    );
    return (
        <WidgetCard title="Commissions to pay" icon={Handshake} iconTone="indigo" viewAll={viewAll("/commissions?view=due", section.count)}>
            {section.count > 0 && <p className="mb-3 text-small text-ink-2">{formatMoney(section.total)} for agents and brokers</p>}
            <TopList accent="indigo" rows={rows} empty={<WidgetEmpty icon={BadgeCheck} tone="success">No agent is waiting for a commission.</WidgetEmpty>} />
        </WidgetCard>
    );
}
