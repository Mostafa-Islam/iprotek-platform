/**
 * File: features/facilities/paths.ts
 * Purpose: Browser URLs for facility photos (client-safe; data.ts is server-only). The Next routes add the login token:
 *          the office through /api/files/facilities/…, residents through /api/files/my-facilities/… (their own building).
 */

export const facilityPhotoUrl = (facilityId: string, photoId: string) => `/api/files/facilities/${facilityId}/${photoId}`;

export const myFacilityPhotoUrl = (facilityId: string, photoId: string) => `/api/files/my-facilities/${facilityId}/${photoId}`;
