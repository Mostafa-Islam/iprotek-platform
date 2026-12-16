/**
 * File: features/leasing/owner-billing/data.ts
 * Purpose: Reads owner invoices, statements and agents' commissions from the API (Step 40, owner-billing.view). The API applies
 *          the company, the module, the permissions and the data scope; null → undefined like features/leasing/data.ts.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import { noNulls } from "../data";
import type { Receipt } from "../rent/types";
import type { Commission, CommissionView, InvoiceView, MonthlyReportList, OwnerBillingOptions, OwnerInvoice, OwnerInvoiceDetail, OwnerStatementDetail, OwnerStatementRow } from "./types";

export async function getOwnerInvoices(filter: { view?: InvoiceView; partyId?: string; agreementId?: string } = {}): Promise<OwnerInvoice[]> {
    return noNulls<OwnerInvoice[]>((await apiGet<unknown[]>(`/owner-invoices${apiQuery(filter)}`)) ?? []);
}

// undefined → 404 page (missing, another company's or outside the scope)
export async function getOwnerInvoice(id: string): Promise<OwnerInvoiceDetail | undefined> {
    const row = await apiGet<unknown>(`/owner-invoices/${id}`);
    return row ? noNulls<OwnerInvoiceDetail>(row) : undefined;
}

export async function getOwnerBillingOptions(): Promise<OwnerBillingOptions | undefined> {
    const row = await apiGet<unknown>("/owner-invoices/form-options");
    return row ? noNulls<OwnerBillingOptions>(row) : undefined;
}

export async function getOwnerReceipt(id: string): Promise<Receipt | undefined> {
    const row = await apiGet<unknown>(`/owner-invoices/receipts/${id}`);
    return row ? noNulls<Receipt>(row) : undefined;
}

export async function getOwnerStatements(filter: { partyId?: string } = {}): Promise<OwnerStatementRow[]> {
    return noNulls<OwnerStatementRow[]>((await apiGet<unknown[]>(`/owner-statements${apiQuery(filter)}`)) ?? []);
}

export async function getOwnerStatement(invoiceId: string): Promise<OwnerStatementDetail | undefined> {
    const row = await apiGet<unknown>(`/owner-statements/${invoiceId}`);
    return row ? noNulls<OwnerStatementDetail>(row) : undefined;
}

// Monthly owner reports (Step 41); a wrong month → undefined
export async function getMonthlyReports(month?: string): Promise<MonthlyReportList | undefined> {
    const list = await apiGet<unknown>(`/owner-monthly-reports${apiQuery({ month })}`);
    return list ? noNulls<MonthlyReportList>(list) : undefined;
}

export async function getCommissions(filter: { view?: CommissionView; contractId?: string } = {}): Promise<Commission[]> {
    return noNulls<Commission[]>((await apiGet<unknown[]>(`/commissions${apiQuery(filter)}`)) ?? []);
}
