/**
 * File: features/auth/components/user-menu.tsx
 * Purpose: Logged-in user box for the topbar: avatar, name, company (or platform role) and a Logout button.
 *          Server component: loads the user on the server, no client JavaScript needed.
 *          portal="platform" → the Super Admin portal's login (even while a support visit is open).
 */
import { LogOut } from "lucide-react";
import { avatarColor, initials } from "@/lib/format";
import { PLATFORM_ROLE_LABEL } from "@/config/platform";
import { cn } from "@/lib/utils";
import { logout } from "../actions";
import { getCurrentUser, getPlatformUser } from "../data";

export default async function UserMenu({ portal = "company" }: { portal?: "company" | "platform" }) {
    const user = portal === "platform" ? await getPlatformUser() : await getCurrentUser();
    if (!user) return null;

    // Second line: the company, or the platform role in the Super Admin portal
    const subtitle = user.platform ? PLATFORM_ROLE_LABEL[user.platform.role] : (user.company?.name ?? "iProtek Platform");

    return (
        <div className="flex items-center gap-3">
            {/* Avatar with initials, color based on the name */}
            <span className={cn("grid size-9 place-items-center rounded-full text-small font-semibold text-white", avatarColor(user.name))}>
                {initials(user.name)}
            </span>

            {/* Name + company (hidden on small screens) */}
            <div className="hidden leading-tight sm:block">
                <p className="text-small font-semibold text-ink">{user.name}</p>
                <p className="text-caption text-ink-3">{subtitle}</p>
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