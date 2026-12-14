/**
 * File: features/leasing/amounts.ts
 * Purpose: How a contract's money reads in lists and pages (client-safe): "QAR 9,000.00 / month" for a lease,
 *          "5% of rent" / "QAR 2,000.00 / period" for a management agreement.
 */
import { formatMoney } from "@/lib/format";
import type { Contract } from "./types";

export const contractAmount = (c: Pick<Contract, "kind" | "monthlyRent" | "feeType" | "feeValue">) =>
    c.kind === "TENANT_LEASE"
        ? c.monthlyRent !== undefined
            ? `${formatMoney(c.monthlyRent)} / month`
            : "—"
        : c.feeType === "PERCENT"
          ? `${c.feeValue}% of rent`
          : c.feeValue !== undefined
            ? `${formatMoney(c.feeValue)} / period`
            : "—";
