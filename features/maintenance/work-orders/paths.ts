/**
 * File: features/maintenance/work-orders/paths.ts
 * Purpose: Browser URLs for work-order files — safe for client components (no API / server code here;
 *          data.ts is server-only).
 */

// URL of a work-order photo, or of a photo of the request it came from, for <img>
// (the Next route /api/files/work-orders/… passes it through with the login token)
export const workOrderPhotoUrl = (workOrderId: string, photoId: string) => `/api/files/work-orders/${workOrderId}/${photoId}`;
