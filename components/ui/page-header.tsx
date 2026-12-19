/**
 * File: components/ui/page-header.tsx
 * Purpose: Standard page title block — blue title, gray subtitle, action buttons on the right.
 * Used at the top of every list and detail page.
 */
import { Tx } from "@/i18n/tx";
type PageHeaderProps = {
    title: string;
    description?: string;
    actions?: React.ReactNode; // buttons shown on the right (Add, Export, …)
};

export default function PageHeader({ title, description, actions }: PageHeaderProps) {
    return (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            {/* Title + subtitle */}
            <div>
                <h1 className="text-h1 font-bold text-primary-600"><Tx>{title}</Tx></h1>
                {description && <p className="mt-1 text-ink-2"><Tx>{description}</Tx></p>}
            </div>

            {/* Actions on the right */}
            {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
    );
}   