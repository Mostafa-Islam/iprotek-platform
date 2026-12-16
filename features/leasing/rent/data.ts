/**
 * File: features/leasing/rent/data.ts
 * Purpose: Reads the rent parts from the API (Step 39, rent.view): the collections list, the money of one lease, the cheque
 *          register, deposits (+ the booking deposit of an offer), a receipt and a tenant statement. The API applies the
 *          company, the module, the permissions and the data scope; null → undefined like features/leasing/data.ts.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import { noNulls } from "../data";
import type { AgingBucket, Cheque, ChequeView, DepositRow, DepositView, LeaseMoney, LeaseNotices, OfferDeposit, Receipt, RentList, RentView, Statement } from "./types";

export async function getRent(filter: { view?: RentView; aging?: AgingBucket } = {}): Promise<RentList> {
    const list = await apiGet<unknown>(`/rent${apiQuery(filter)}`);
    return list ? noNulls<RentList>(list) : { rows: [], totals: { count: 0, amount: 0, paid: 0, balance: 0 }, graceDays: 0 };
}

// Everything about the money of one tenant lease
export async function getLeaseMoney(contractId: string): Promise<LeaseMoney | undefined> {
    const row = await apiGet<unknown>(`/rent/contracts/${contractId}`);
    return row ? noNulls<LeaseMoney>(row) : undefined;
}

// Overdue notices emailed to the tenant (Step 41)
export async function getLeaseNotices(contractId: string): Promise<LeaseNotices | undefined> {
    const row = await apiGet<unknown>(`/rent/contracts/${contractId}/notices`);
    return row ? noNulls<LeaseNotices>(row) : undefined;
}

export async function getCheques(filter: { view?: ChequeView } = {}): Promise<Cheque[]> {
    return noNulls<Cheque[]>((await apiGet<unknown[]>(`/rent-cheques${apiQuery(filter)}`)) ?? []);
}

export async function getDeposits(filter: { view?: DepositView } = {}): Promise<DepositRow[]> {
    return noNulls<DepositRow[]>((await apiGet<unknown[]>(`/lease-deposits${apiQuery(filter)}`)) ?? []);
}

export async function getOfferDeposit(offerId: string): Promise<OfferDeposit | undefined> {
    const row = await apiGet<unknown>(`/lease-deposits/offers/${offerId}`);
    return row ? noNulls<OfferDeposit>(row) : undefined;
}

export async function getReceipt(id: string): Promise<Receipt | undefined> {
    const row = await apiGet<unknown>(`/rent/receipts/${id}`);
    return row ? noNulls<Receipt>(row) : undefined;
}

export async function getStatement(contractId: string): Promise<Statement | undefined> {
    const row = await apiGet<unknown>(`/rent/contracts/${contractId}/statement`);
    return row ? noNulls<Statement>(row) : undefined;
}
