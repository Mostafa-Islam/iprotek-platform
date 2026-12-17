/**
 * File: features/services/paths.ts
 * Purpose: Browser URLs of the module's files (Step 43, client-safe): always our own proxy, which adds the login token. Form photos,
 *          signatures and PDFs are personal data → the proxy sends them with "no-store".
 */
export const serviceImageUrl = (serviceId: string) => `/api/files/services/${serviceId}`;
export const myServiceImageUrl = (serviceId: string) => `/api/files/my-services/${serviceId}`;
export const requestPhotoUrl = (requestId: string, photoId: string) => `/api/files/service-requests/${requestId}/${photoId}`;
export const formPhotoUrl = (formId: string, photoId: string) => `/api/files/inspections/${formId}/photos/${photoId}`;
export const signatureUrl = (formId: string, party: string) => `/api/files/inspections/${formId}/signatures/${party}`;
export const formPdfUrl = (formId: string) => `/api/files/inspections/${formId}/pdf`;
export const myFormPdfUrl = (formId: string) => `/api/files/my-inspections/${formId}`;
