/**
 * File: features/auth/components/user-menu.tsx
 * Purpose: Logged-in user box for the topbar: avatar, name, company and a Logout button.
 *          Server component: loads the user on the server, no client JavaScript needed.
 */
import { LogOut } from "lucide-react";
import { avatarColor, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { logout } from "../actions";
import { getCurrentUser } from "../data";

export default async function UserMenu() {
    const user = await getCurrentUser();
    if (!user) return null;

    return (
        <div className="flex items-center gap-3">
            {/* Avatar with initials, color based on the name */}
            <span className={cn("grid size-9 place-items-center rounded-full text-small font-semibold text-white", avatarColor(user.name))}>
                {initials(user.name)}
            </span>

            {/* Name + company (hidden on small screens) */}
            <div className="hidden leading-tight sm:block">
                <p className="text-small font-semibold text-ink">{user.name}</p>
                <p className="text-caption text-ink-3">{user.company?.name ?? "iProtek Platform"}</p>
            </div>

            {/* Logout: a form that calls the Server Action directly */}
            <form action={logout}>
                <button type="submit" aria-label="Log out" title="Log out" className="grid size-9 place-items-center rounded-control text-ink-2 hover:bg-danger-soft hover:text-danger">
                    <LogOut className="size-4" />
                </button>
            </form>
        </div>
    );
}