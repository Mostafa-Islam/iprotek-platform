/**
 * File: features/users/paths.ts
 * Purpose: Client-safe URLs of residents (Step 34): the detail page and a document file through the Next file proxy
 *          (app/api/files/residents/… — no-store: every open reaches the API, which logs it as DOWNLOAD).
 */

// /users/<id>, optionally on one tab (?tab=documents)
export const residentHref = (id: string, tab?: "documents" | "stays") => `/users/${id}${tab ? `?tab=${tab}` : ""}`;

// One resident document (download → saved instead of opened)
export const residentDocumentUrl = (residentId: string, docId: string, download = false) =>
    `/api/files/residents/${residentId}/${docId}${download ? "?download=1" : ""}`;
