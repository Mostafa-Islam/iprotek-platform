/**
 * File: features/leasing/paths.ts
 * Purpose: Client-safe URLs of the Leasing module: a contract document through the Next file proxy
 *          (app/api/files/contracts/…, "no-store" — every open reaches the API, which writes a DOWNLOAD audit row).
 */

// Open (inline) or download (?download=1) a contract document
export const contractDocumentUrl = (contractId: string, docId: string, download = false) => `/api/files/contracts/${contractId}/${docId}${download ? "?download=1" : ""}`;
