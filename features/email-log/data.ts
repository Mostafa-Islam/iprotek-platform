/**
 * File: features/email-log/data.ts
 * Purpose: Reads one filtered page of the email log (core, Step 41, email-log.view). The API applies the company and the data scope.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { EmailFilters, EmailPage } from "./types";

const PAGE_SIZE = 25;

// Newest first. A bad filter (e.g. end before start) → empty page instead of an error page.
export async function getEmails(filters: EmailFilters): Promise<EmailPage> {
    return (await apiGet<EmailPage>(`/email-log${apiQuery({ ...filters, pageSize: String(PAGE_SIZE) })}`)) ?? { rows: [], total: 0, page: 1, pageSize: PAGE_SIZE };
}
