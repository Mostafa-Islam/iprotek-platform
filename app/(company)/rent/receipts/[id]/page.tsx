/**
 * File: app/(company)/rent/receipts/[id]/page.tsx
 * URL: /rent/receipts/<receipt id>
 * Purpose: One receipt to print (RCPT-000001, rent.view, Step 39): rent payment or deposit — company (Arabic name too), payer,
 *          amount in figures and English words, method, what it paid. A voided one prints with a VOID stamp and the reason.
 *          Missing, another company's or outside the scope → 404 (the API decides).
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import { getCurrentUser, userCan } from "@/features/auth/data";
import ReceiptSheet from "@/features/leasing/rent/components/receipt-sheet";
import { getReceipt } from "@/features/leasing/rent/data";
import { hasModule } from "@/lib/permissions";

export default function ReceiptPage({ params }: PageProps<"/rent/receipts/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the receipt…</p>}>
            <ReceiptContent params={params} />
        </Suspense>
    );
}

async function ReceiptContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "rent.view")) forbidden();

    const receipt = await getReceipt((await params).id);
    if (!receipt) notFound();

    return <ReceiptSheet receipt={receipt} />;
}
