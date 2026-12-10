/**
 * File: app/(company)/a/[code]/page.tsx
 * URL: /a/<asset code>  (e.g. /a/AST-00003 — the address inside every printed asset QR label)
 * Purpose: Scan link → the asset page. The API looks the code up IN THE USER'S COMPANY with their data scope
 *          (GET /assets/by-code/:code, assets.view) → redirect to /assets/<id>.
 *          Unknown code, another company's code or a building outside the user's scope → the normal 404 page
 *          (nothing tells whether the code exists elsewhere); no assets.view (e.g. a resident) → "No access".
 *          Not logged in → proxy.ts sends to /login?next=/a/<code> and the login comes back here.
 */
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getAssetIdByCode } from "@/features/maintenance/data";

// Page shell: the code is read inside <Suspense> (Cache Components)
export default function AssetScanPage({ params }: PageProps<"/a/[code]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Opening asset…</p>}>
            <AssetScan params={params} />
        </Suspense>
    );
}

// Code → id → asset page (404 otherwise)
async function AssetScan({ params }: { params: Promise<{ code: string }> }) {
    const { code } = await params;
    const id = await getAssetIdByCode(code); // real codes (AST-00003) need no decoding; junk → 404
    if (!id) notFound();
    return redirect(`/assets/${id}`); // "return" = the component never renders anything
}
