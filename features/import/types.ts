/**
 * File: features/import/types.ts
 * Purpose: Types for bulk import (Settings → Import), the same shapes as the API's /import routes.
 *          Client-safe (no server code).
 */

// The 6 entities (URL key, same as the API)
export const IMPORT_ENTITY_KEYS = ["units", "residents", "staff", "assets", "vendors", "parts"] as const;
export type ImportEntityKey = (typeof IMPORT_ENTITY_KEYS)[number];

// One column of a template (for the review table and the card's column list)
export type ImportColumn = { key: string; header: string; required: boolean; help?: string };

// An entity the user may import (GET /import/entities = has its create permission)
export type ImportEntity = { key: ImportEntityKey; label: string; permission: string; columns: ImportColumn[] };

export type ImportStatus = "PREVIEW" | "IMPORTED" | "FAILED" | "EXPIRED";

// A problem in one row; column = a column key, null = the whole row (a rule like "U-0301 already has a Unit Owner")
export type RowIssue = { column: string | null; message: string };

// One row of the review table
export type ImportRow = { row: number; cells: Record<string, string>; issues: RowIssue[] };

// History row (GET /import/jobs)
export type ImportJobSummary = {
    id: string;
    entity: ImportEntityKey;
    label: string;
    fileName: string;
    status: ImportStatus;
    totalRows: number;
    validRows: number;
    errorRows: number;
    createdCount: number;
    skippedCount: number;
    createdByName: string;
    createdAt: string;
    expiresAt: string;
    committedAt: string | null;
};

// Review / result (preview, GET /import/jobs/:id, commit): rows only while PREVIEW
export type ImportJob = ImportJobSummary & {
    createdCodes: string[];
    failureMessage: string | null;
    columns: ImportColumn[];
    rows: ImportRow[];
};
