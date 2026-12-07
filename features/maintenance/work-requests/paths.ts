/**
 * File: features/maintenance/work-requests/paths.ts
 * Purpose: Browser URLs for work-request files — safe for client components (no API / server code here;
 *          data.ts is server-only).
 */

// URL of a photo for <img> (the Next route /api/files/… passes it through with the login token)
export const photoUrl = (requestId: string, photoId: string) => `/api/files/work-requests/${requestId}/${photoId}`;
