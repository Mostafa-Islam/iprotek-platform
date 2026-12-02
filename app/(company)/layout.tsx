// Wraps every company portal page in the CompanyShell (sidebar + top bar).
// "(company)" is a route group — it does not appear in the URL.
import CompanyShell from "@/components/layout/company-shell";

export default function CompanyLayout({ children }: LayoutProps<"/">) {
    return <CompanyShell>{children}</CompanyShell>;
}