/**
 * File: features/auth/components/portal-badge.tsx
 * Purpose: 🔑 "Portal" badge next to a staff member's or resident's name when they have (or had) a login.
 */
import { KeyRound } from "lucide-react";
import Badge from "@/components/ui/badge";
import type { PortalStatus } from "../portal";

const LOOK: Record<PortalStatus, { tone: "success" | "warning" | "neutral"; label: string }> = {
    active: { tone: "success", label: "Portal" },
    pending: { tone: "warning", label: "Portal • pending" },
    inactive: { tone: "neutral", label: "Portal • off" },
};

export default function PortalBadge({ status }: { status?: PortalStatus }) {
    if (!status) return null;
    return (
        <Badge tone={LOOK[status].tone}>
            <KeyRound className="size-3" />
            {LOOK[status].label}
        </Badge>
    );
}
