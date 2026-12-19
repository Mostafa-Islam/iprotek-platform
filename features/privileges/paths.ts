/**
 * File: features/privileges/paths.ts
 * Purpose: Browser URLs of the module's pictures (Step 44, client-safe): always our own proxy, which adds the login token. version =
 *          updatedAt: a replaced picture has the same address, so the browser needs another one.
 */
export const partnerLogoUrl = (id: string, version: string) => `/api/files/privileges/partners/${id}?v=${encodeURIComponent(version)}`;
export const offerImageUrl = (id: string, version: string) => `/api/files/privileges/offers/${id}?v=${encodeURIComponent(version)}`;
export const myOfferImageUrl = (id: string) => `/api/files/privileges/my-offers/${id}`;
export const myPartnerLogoUrl = (id: string) => `/api/files/privileges/my-partners/${id}`;
