/**
 * File: features/resident-app/app-look.ts
 * Purpose: The company's colour in the resident app (Step 44), pure: contrast with white text (a light colour would make buttons unreadable)
 *          and the shades that replace our blue ones. Tested in app-look.test.mts. ⚠ The contrast rule is also in the API
 *          (src/settings/app-color.ts).
 */
export const DEFAULT_COLOR = "#2563EB";

// WCAG contrast of a colour with white: 4.5 or more is readable
export function contrastWithWhite(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}
export const isReadable = (hex: string) => contrastWithWhite(hex) >= 4.5;

// CSS variables for the app's frame; {} = our own blue
export function shades(color: string | null | undefined): Record<string, string> {
    if (!color || !/^#[0-9a-f]{6}$/i.test(color) || !isReadable(color)) return {};
    return {
        "--color-primary-50": `color-mix(in oklab, ${color} 8%, white)`,
        "--color-primary-100": `color-mix(in oklab, ${color} 18%, white)`,
        "--color-primary-500": `color-mix(in oklab, ${color} 85%, white)`,
        "--color-primary-600": color,
        "--color-primary-700": `color-mix(in oklab, ${color} 85%, black)`,
    };
}
