/**
 * File: features/maintenance/paths.ts
 * Purpose: Browser URLs for asset files — safe for client components (no API / server code here;
 *          data.ts is server-only).
 */

// URL of an asset photo / PDF for <img> or a link (the Next route /api/files/assets/… adds the login token).
// download = true → the browser saves it instead of opening it
export const assetFileUrl = (assetId: string, fileId: string, download = false) => `/api/files/assets/${assetId}/${fileId}${download ? "?download=1" : ""}`;
