/**
 * File: app/(company)/settings/categories/page.tsx
 * URL: /settings/categories
 * Purpose: Settings → Categories (Maintenance module) — 5 sections: Assets, Parts, Work Orders,
 *          Preventive Maintenance, Defects (DLP, Step 36); each with its list + Add / Edit / Delete (delete blocked when used).
 *          (Replaces the old /assets/categories page, which now redirects here.)
 */
import { Suspense } from "react";
import { Boxes, Bug, CalendarClock, Package, Tags, Wrench, type LucideIcon } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import SectionCard from "@/components/ui/section-card";
import Can from "@/features/auth/components/can";
import AddCategoryButton from "@/features/maintenance/components/add-category-button";
import CategoriesTable from "@/features/maintenance/components/categories-table";
import { getCategories } from "@/features/maintenance/data";
import { CATEGORY_TYPE_INFO, CATEGORY_TYPES, type CategoryType } from "@/features/maintenance/types";
import { getCurrentUser } from "@/features/auth/data";
import { hasModule } from "@/lib/permissions";

// Icon of each section
const TYPE_ICON: Record<CategoryType, LucideIcon> = { ASSET: Boxes, PART: Package, WORK_ORDER: Wrench, PM: CalendarClock, DEFECT: Bug };

export default function CategoriesSettingsPage() {
    return (
        <>
            <PageHeader title="Categories" description="Lists used to group assets, parts, work orders, preventive maintenance and defects" />

            <Suspense fallback={<p className="text-ink-3">Loading categories…</p>}>
                <CategorySections />
            </Suspense>
        </>
    );
}

// All categories in one API call, split into the 5 sections
async function CategorySections() {
    // Module page: only when the company has Asset & Maintenance
    if (!hasModule(await getCurrentUser(), "maintenance")) {
        return <EmptyState icon={Tags} title="Module not enabled" description="Categories come with the Asset & Maintenance module." />;
    }

    const categories = await getCategories();

    return (
        <div className="space-y-6">
            {CATEGORY_TYPES.map((type) => {
                const rows = categories.filter((c) => c.type === type);
                return (
                    <SectionCard key={type} icon={TYPE_ICON[type]} title={`${CATEGORY_TYPE_INFO[type].label} (${rows.length})`} description={CATEGORY_TYPE_INFO[type].description}>
                        {/* Add button of this section (hidden without "categories.create") */}
                        <div className="mb-4 flex justify-end">
                            <Can permission="categories.create">
                                <AddCategoryButton type={type} />
                            </Can>
                        </div>
                        <CategoriesTable data={rows} />
                    </SectionCard>
                );
            })}
        </div>
    );
}
