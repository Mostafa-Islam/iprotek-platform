/**
 * File: features/import/data.ts
 * Purpose: Reads bulk-import data from the NestJS API: the entities the user may import (their create
 *          permission), the last imports (history) and one import (review rows / result).
 *          The API already sends the UI shapes (dates as ISO strings).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { ImportEntity, ImportJob, ImportJobSummary } from "./types";

// Entities this user can import (GET /import/entities)
export async function getImportEntities(): Promise<ImportEntity[]> {
    return (await apiGet<ImportEntity[]>("/import/entities")) ?? [];
}

// Last 20 imports of the entities this user can import
export async function getImportJobs(): Promise<ImportJobSummary[]> {
    return (await apiGet<ImportJobSummary[]>("/import/jobs")) ?? [];
}

// One import (rows only while it is still a preview); undefined when missing / bad id
export async function getImportJob(id: string): Promise<ImportJob | undefined> {
    return apiGet<ImportJob>(`/import/jobs/${encodeURIComponent(id)}`);
}
