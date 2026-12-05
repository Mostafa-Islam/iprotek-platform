/**
 * File: features/auth/components/can.tsx
 * Purpose: Shows its children only if the logged-in user has the permission.
 *          Usage: <Suspense fallback={null}><Can permission="buildings.create">…</Can></Suspense>
 *          (UI only — the API also checks every request.)
 */
import { getCurrentUser, userCan } from "../data";

type CanProps = { permission: string; children: React.ReactNode };

export default async function Can({ permission, children }: CanProps) {
    const user = await getCurrentUser();
    return userCan(user, permission) ? children : null;
}