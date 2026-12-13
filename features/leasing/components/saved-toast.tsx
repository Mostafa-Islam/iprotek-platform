"use client";
/**
 * File: features/leasing/components/saved-toast.tsx
 * Purpose: The small "saved" message in the corner after a create ("ENQ-000012 added"), hidden after 4 seconds.
 *          useSavedToast() gives the message setter and the element to render.
 */
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

export function useSavedToast() {
    const [message, setMessage] = useState<string | null>(null);

    // Hide the message after 4 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 4000);
        return () => clearTimeout(timer);
    }, [message]);

    const toast = message && (
        <div role="status" className="fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink shadow-pop">
            <CheckCircle2 className="size-4" />
            {message}
        </div>
    );
    return { show: setMessage, toast };
}
