/**
 * File: features/maintenance/scan-url.ts
 * Purpose: The address inside an asset QR label: <QR_BASE_URL>/a/<asset code> (e.g. https://…/a/AST-00003).
 *          Short, readable and stable — no id, no token, no secret; the /a/<code> page looks the code up in the
 *          logged-in user's company. QR_BASE_URL is its own env (falls back to APP_URL) so the printed domain stays
 *          fixed even when the app moves: labels are permanent once printed.
 */
// Server only: reads the env (QR_BASE_URL / APP_URL are not sent to the browser)
import "server-only";

// Base of every printed QR (no trailing slash)
export const QR_BASE_URL = (process.env.QR_BASE_URL || process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

// "AST-00003" → "https://…/a/AST-00003"
export const assetScanUrl = (assetCode: string) => `${QR_BASE_URL}/a/${encodeURIComponent(assetCode)}`;
