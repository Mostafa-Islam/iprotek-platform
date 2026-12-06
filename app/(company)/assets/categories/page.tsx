/**
 * File: app/(company)/assets/categories/page.tsx
 * URL: /assets/categories
 * Purpose: Old address of the asset categories page → moved to Settings → Categories
 *          (one page for asset, part, work-order and PM categories). Kept so old links still work.
 */
import { redirect } from "next/navigation";

export default function AssetCategoriesRedirect() {
    redirect("/settings/categories");
}
