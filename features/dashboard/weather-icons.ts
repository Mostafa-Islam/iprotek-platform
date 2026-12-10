/**
 * File: features/dashboard/weather-icons.ts
 * Purpose: Weather condition (from the API: src/integrations/weather/weather-rules.ts maps the WMO code → condition +
 *          label) → lucide icon. The only weather mapping on the front end; clear / partly cloudy use a moon at night.
 */
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Sun, Thermometer, type LucideIcon } from "lucide-react";
import type { WeatherCondition } from "./types";

const ICONS: Record<WeatherCondition, { day: LucideIcon; night: LucideIcon }> = {
    clear: { day: Sun, night: Moon },
    "partly-cloudy": { day: CloudSun, night: CloudMoon },
    cloudy: { day: Cloud, night: Cloud },
    fog: { day: CloudFog, night: CloudFog },
    drizzle: { day: CloudDrizzle, night: CloudDrizzle },
    rain: { day: CloudRain, night: CloudRain },
    snow: { day: CloudSnow, night: CloudSnow },
    thunderstorm: { day: CloudLightning, night: CloudLightning },
    unknown: { day: Thermometer, night: Thermometer },
};

// Unknown condition (API newer than the front end) → thermometer
export function weatherIcon(condition: WeatherCondition, isDay: boolean): LucideIcon {
    const icons = ICONS[condition] ?? ICONS.unknown;
    return isDay ? icons.day : icons.night;
}
