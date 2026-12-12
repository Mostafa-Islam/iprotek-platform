/**
 * File: features/maintenance/defects/paths.ts
 * Purpose: Browser URLs for defect files — safe for client components (no API / server code here; data.ts is server-only).
 */

// URL of a defect photo, or of a photo of the request it came from, for <img>
// (the Next route /api/files/defects/… passes it through with the login token)
export const defectPhotoUrl = (defectId: string, photoId: string) => `/api/files/defects/${defectId}/${photoId}`;
