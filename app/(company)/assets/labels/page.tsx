/**
 * File: app/(company)/assets/labels/page.tsx
 * URL: /assets/labels?codes=AST-00001,AST-00002&layout=sheet|single
 *      (from the Asset Register: "Print labels" = the selected rows, "Print all in this filter" = the rows shown;
 *       from the asset page: "Print QR label" = one code, layout single)
 * Purpose: Print page for asset QR labels → the browser's print dialog (paper or "Save as PDF"), like the reports.
 *          Two layouts: A4 sheet of 24 (3 × 8, 63.5 × 33.9 mm) or one 50 × 30 mm label per page (label printers),
 *          each with its own named @page (globals.css). Labels come from GET /assets/labels (assets.view, same data
 *          scope as the asset files): codes not found / outside the user's buildings are skipped and only counted.
 *          At most 200 labels per print (the API answers 400 above; the page says so before asking).
 *          The toolbar (not printed) shows the address encoded in the QRs — check it before printing real labels.
 *          No audit row: a print is a read of non-sensitive data (no cost on labels).
 */
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, QrCode as QrIcon } from "lucide-react";
import { z } from "zod";
import EmptyState from "@/components/ui/empty-state";
import PrintButton from "@/components/ui/print-button";
import { getCurrentUser } from "@/features/auth/data";
import AssetLabel from "@/features/maintenance/components/asset-label";
import { getAssetLabels } from "@/features/maintenance/data";
import { QR_BASE_URL } from "@/features/maintenance/scan-url";
import { LABEL_LAYOUTS, MAX_LABELS, type LabelLayout } from "@/features/maintenance/types";
import { pickOne } from "@/lib/url-filters";
import { cn } from "@/lib/utils";

// Labels per A4 sheet (3 columns × 8 rows)
const PER_SHEET = 24;

// "ast-00001, AST-00002,AST-00001" → ["AST-00001", "AST-00002"] (same format check as the API)
function parseCodes(raw: string | string[] | undefined): string[] {
    if (typeof raw !== "string") return [];
    const codes = raw.split(",").map((c) => c.trim().toUpperCase()).filter((c) => /^[A-Z0-9]{1,10}-\d{1,10}$/.test(c));
    return [...new Set(codes)];
}

// Page shell: searchParams are read inside <Suspense> (Cache Components)
export default function AssetLabelsPage({ searchParams }: PageProps<"/assets/labels">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Preparing labels…</p>}>
            <LabelsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function LabelsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const params = await searchParams;
    const codes = parseCodes(params.codes);
    const layout: LabelLayout = pickOne(params.layout, z.enum(LABEL_LAYOUTS)) ?? "sheet";

    // Nothing chosen, or too many for one print → explain instead of calling the API
    if (!codes.length) return <Problem title="No assets chosen" description="Select assets in the Asset Register, then choose “Print labels”." />;
    if (codes.length > MAX_LABELS) {
        return <Problem title={`Too many labels (${codes.length})`} description={`At most ${MAX_LABELS} labels per print — narrow the filter or select fewer assets.`} />;
    }

    const [user, result] = await Promise.all([getCurrentUser(), getAssetLabels(codes)]);
    if (!result) return <Problem title="These labels can't be printed" description="The list of assets wasn't accepted — go back to the Asset Register and try again." />;
    const { labels, skipped } = result;
    const companyName = user?.company?.name ?? "";

    // Same codes, other layout (toolbar switch)
    const layoutHref = (l: LabelLayout) => `/assets/labels?codes=${encodeURIComponent(codes.join(","))}&layout=${l}`;

    return (
        <>
            {/* ---------- Toolbar (not printed) ---------- */}
            <div className="mb-6 space-y-4 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/assets"
                            aria-label="Back to the Asset Register"
                            className="grid size-9 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-primary-50"
                        >
                            <ArrowLeft className="size-4 rtl:rotate-180" />
                        </Link>
                        <div>
                            <h1 className="text-h1 font-bold text-ink">Print QR labels</h1>
                            <p className="text-small text-ink-3">
                                {labels.length} label{labels.length === 1 ? "" : "s"}
                                {skipped > 0 && ` · ${skipped} skipped (not found or outside your buildings)`}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Layout switch (keeps the same assets) */}
                        <div role="group" aria-label="Label layout" className="inline-flex rounded-control border border-border bg-surface p-1">
                            <LayoutLink href={layoutHref("sheet")} active={layout === "sheet"} label="A4 sheet (3 × 8)" />
                            <LayoutLink href={layoutHref("single")} active={layout === "single"} label="Label printer (50 × 30 mm)" />
                        </div>
                        {labels.length > 0 && <PrintButton />}
                    </div>
                </div>

                {/* What the QRs open — printed labels can't change, so check the domain first */}
                <div className="rounded-control border border-border bg-surface px-4 py-3 text-small text-ink-2">
                    <p>
                        QR address: <span className="font-mono text-ink">{QR_BASE_URL}/a/&lt;asset code&gt;</span>
                        {labels[0] && (
                            <>
                                {" "}
                                — e.g. <span className="font-mono text-ink">{`${QR_BASE_URL}/a/${labels[0].assetCode}`}</span>
                            </>
                        )}
                    </p>
                    <p className="mt-1 text-caption text-ink-3">
                        Print at 100 % (“Actual size”, not “Fit to page”). Scanning opens the asset after login; people without access see “No access”.
                    </p>
                </div>
            </div>

            {/* ---------- Labels ---------- */}
            {labels.length === 0 ? (
                <Problem title="No labels to print" description="None of these assets were found in your buildings." />
            ) : layout === "sheet" ? (
                // A4: 24 per sheet, a page break after each sheet
                chunks(labels, PER_SHEET).map((sheet, i) => (
                    <div
                        key={i}
                        className={cn(
                            "label-sheet grid grid-cols-[repeat(3,63.5mm)] grid-rows-[repeat(8,33.9mm)] gap-x-[2.5mm] gap-y-0",
                            "mb-8 w-fit bg-white p-[2mm] shadow-card print:mb-0 print:p-0 print:shadow-none",
                            i > 0 && "break-before-page",
                        )}
                    >
                        {sheet.map((l) => (
                            <AssetLabel key={l.id} label={l} layout="sheet" companyName={companyName} />
                        ))}
                    </div>
                ))
            ) : (
                // Label printer: one label per page
                <div className="flex flex-wrap gap-4 print:block">
                    {labels.map((l, i) => (
                        <div key={l.id} className={cn("label-single w-fit bg-white shadow-card print:shadow-none", i > 0 && "print:break-before-page")}>
                            <AssetLabel label={l} layout="single" companyName={companyName} />
                        </div>
                    ))}
                </div>
            )}
        </>
    );
}

// One option of the layout switch
function LayoutLink({ href, active, label }: { href: string; active: boolean; label: string }) {
    return (
        <Link
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("rounded-[8px] px-3 py-1.5 text-small font-medium", active ? "bg-primary-600 text-white" : "text-ink-2 hover:bg-bg")}
        >
            {label}
        </Link>
    );
}

// Empty / error box with a way back
function Problem({ title, description }: { title: string; description: string }) {
    return (
        <EmptyState
            icon={QrIcon}
            title={title}
            description={description}
            action={
                <Link href="/assets" className="inline-flex h-10 items-center rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back to the Asset Register
                </Link>
            }
        />
    );
}

// [a, b, c, d] → [[a, b], [c, d]]
function chunks<T>(items: T[], size: number): T[][] {
    const out: T[][] = [];
    for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
    return out;
}
