/**
 * File: components/ui/form/form-section.tsx
 * Purpose: Titled group of fields inside a long form (icon + blue title, fields under it).
 *          Same look as the sections of the Add Admin form.
 */
import type { LucideIcon } from "lucide-react";

type FormSectionProps = { icon: LucideIcon; title: string; children: React.ReactNode };

export default function FormSection({ icon: Icon, title, children }: FormSectionProps) {
    return (
        <section className="space-y-4">
            <h3 className="flex items-center gap-2 font-semibold text-primary-700">
                <Icon className="size-4" />
                {title}
            </h3>
            {children}
        </section>
    );
}
