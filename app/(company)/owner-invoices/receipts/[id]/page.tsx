/**
 * File: app/(company)/owner-invoices/receipts/[id]/page.tsx
 * URL: /owner-invoices/receipts/<receipt id>
 * Purpose: The receipt of a payment an owner made on an invoice (RCPT-000001, owner-billing.view, Step 40) — the same paper as
 *          the rent receipts (receipt-sheet.tsx). Missing or outside the scope → 404 (the API decides).
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getOwnerReceipt } from "@/features/leasing/owner-billing/data";
import ReceiptSheet from "@/features/leasing/rent/components/receipt-sheet";
import { hasModule } from "@/lib/permissions";

export default function OwnerReceiptPage({ params }: PageProps<"/owner-invoices/receipts/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the receipt…</p>}>
            <ReceiptContent params={params} />
        </Suspense>
    );
}

async function ReceiptContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "owner-billing.view")) forbidden();

    const receipt = await getOwnerReceipt((await params).id);
    if (!receipt) notFound();
    return <ReceiptSheet receipt={receipt} />;
}
