"use client";
/**
 * File: features/facilities/components/photo-strip.tsx
 * Purpose: The facility's photos for residents ("Book a facility" page): the shared PhotoGrid with the large view, read-only,
 *          through the residents' own file route (/api/files/my-facilities/… — their building only).
 */
import PhotoGrid from "@/components/ui/photo-grid";
import { myFacilityPhotoUrl } from "../paths";

export default function PhotoStrip({ facilityId, photoIds, name }: { facilityId: string; photoIds: string[]; name: string }) {
    return <PhotoGrid photos={photoIds.map((id, i) => ({ id, url: myFacilityPhotoUrl(facilityId, id), fileName: `${name} ${i + 1}` }))} />;
}
