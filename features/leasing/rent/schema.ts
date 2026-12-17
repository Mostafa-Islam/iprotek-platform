/**
 * File: features/leasing/rent/schema.ts
 * Purpose: Form rules of the rent parts (Step 39), same limits as the API: the payment form (+ optional split), several
 *          cheques at once, the deposit settlement, and stepSchema() — the small "one step" dialogs (a date, a reason, an
 *          amount…) described as data (components/step-dialog.tsx).
 */
import { z } from "zod";
import { DEDUCTION_KINDS, OFFICE_METHODS } from "./types";

const date = z.iso.date("Pick a date");
// Typed amount: more than 0, at most 2 decimals
export const amount = z.number("Enter an amount").positive("More than 0").max(9_999_999_999.99, "Too large").multipleOf(0.01, "At most 2 decimals");
const chequeNumber = z.string().trim().min(1, "Enter the number").max(30).regex(/^[A-Za-z0-9-]+$/, "Letters and digits only");

// ---------- Payment ----------

export const paymentFormSchema = z.object({
    receivedOn: date,
    amount,
    method: z.enum(OFFICE_METHODS),
    reference: z.string().trim().max(100),
    notes: z.string().trim().max(2000),
    custom: z.boolean(), // false = oldest installment first
    split: z.array(z.object({ installmentId: z.string(), amount: z.number().min(0, "0 or more").optional() })), // same order as the open installments
});
export type PaymentFormValues = z.infer<typeof paymentFormSchema>;

// ---------- Several cheques ----------

export const chequesFormSchema = z.object({
    receivedOn: date,
    bankName: z.string().trim().min(2, "Enter the bank").max(100),
    drawerName: z.string().trim().min(2, "Enter the name on the account").max(150),
    cheques: z.array(z.object({ chequeNumber, amount, chequeDate: date, installmentNumber: z.number("Installment").int().min(1) })).min(1, "Add at least one cheque").max(60),
});
export type ChequesFormValues = z.infer<typeof chequesFormSchema>;

// ---------- Deposit settlement ----------

export const settlementFormSchema = z.object({
    deductions: z.array(
        z.object({ kind: z.enum(DEDUCTION_KINDS), amount, reason: z.string().trim().min(3, "Say what it is for").max(300), workOrderCode: z.string().trim().max(30), claimId: z.string() }), // claimId = a proposed deduction (Step 43)
    ),
    notes: z.string().trim().max(2000),
});
export type SettlementFormValues = z.infer<typeof settlementFormSchema>;

// ---------- One-step dialogs ----------

// One field of a step dialog; the values are text (the caller turns money into a number)
export type StepField = {
    name: string;
    label: string;
    type: "date" | "text" | "textarea" | "money" | "select";
    required?: boolean;
    min?: number; // text: at least N characters
    max?: string; // date: latest day
    hint?: string;
    options?: { value: string; label: string }[];
    value?: string; // default
};

const MONEY = /^\d{1,10}(\.\d{1,2})?$/;

export const stepSchema = (fields: StepField[]) =>
    z.record(z.string(), z.string()).superRefine((values, ctx) => {
        for (const f of fields) {
            const text = (values[f.name] ?? "").trim();
            const fail = (message: string) => ctx.addIssue({ code: "custom", path: [f.name], message });
            if (!text) {
                if (f.required) fail(f.type === "select" ? "Select one" : "Required");
            } else if (f.min && text.length < f.min) fail(`At least ${f.min} characters`);
            else if (f.type === "money" && !MONEY.test(text)) fail("An amount with at most 2 decimals");
            else if (f.type === "date" && f.max && text > f.max) fail("Can't be in the future");
        }
    });
