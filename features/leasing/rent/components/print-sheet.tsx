/**
 * File: features/leasing/rent/components/print-sheet.tsx
 * Purpose: The paper of the rent print pages (Step 39: receipt, tenant statement): back link + Print button (not printed), the
 *          company header (name, Arabic name, CR number, address, phone) and the document title. Server component; A4 page rules
 *          are the shared ones in globals.css.
 */
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PrintButton from "@/components/ui/print-button";
import type { CompanyHeader } from "../types";

type PrintSheetProps = { company: CompanyHeader; title: string; code: string; backHref: string; backLabel: string; children: React.ReactNode };

export default function PrintSheet({ company, title, code, backHref, backLabel, children }: PrintSheetProps) {
    return (
        <>
            <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between print:hidden">
                <Link href={backHref} className="inline-flex items-center gap-2 text-small font-medium text-primary-600 hover:underline">
                    <ArrowLeft className="size-4 rtl:rotate-180" />
                    {backLabel}
                </Link>
                <PrintButton />
            </div>

            <article className="relative mx-auto max-w-3xl rounded-card border border-border bg-surface p-8 shadow-card print:max-w-none print:border-0 print:p-0 print:shadow-none">
                <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                    <div>
                        <p className="text-h3 font-semibold text-ink">{company.name}</p>
                        {company.nameAr && (
                            <p lang="ar" dir="rtl" className="text-start text-h3 font-semibold text-ink">
                                {company.nameAr}
                            </p>
                        )}
                        <p className="mt-1 text-caption text-ink-3">
                            {[company.crNumber && `CR ${company.crNumber}`, company.address, company.phone].filter(Boolean).join(" · ")}
                        </p>
                    </div>
                    <div className="text-end">
                        <h1 className="text-h3 font-semibold text-ink">{title}</h1>
                        <p className="font-mono text-small text-ink-2">{code}</p>
                    </div>
                </header>
                {children}
            </article>
        </>
    );
}
