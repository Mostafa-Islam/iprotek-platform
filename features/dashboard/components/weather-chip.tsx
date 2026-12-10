/**
 * File: features/dashboard/components/weather-chip.tsx
 * Purpose: Weather chip of the dashboard hero (async server component in its own <Suspense fallback={null}>):
 *          semi-transparent white pill "icon 25°C"; nothing at all until loaded or when the weather is unavailable
 *          (no layout jump). Hover / keyboard focus → popover (CSS only): label, feels like, humidity, high / low,
 *          updated time (company time zone), Open-Meteo attribution link. Heat alert (API rule: feels like ≥ 45 °C)
 *          → warning-coloured chip + "Extreme heat — plan outdoor work carefully".
 */
import { createElement } from "react";
import { TriangleAlert } from "lucide-react";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getWeather } from "../data";
import { weatherIcon } from "../weather-icons";

// Whole degrees on screen (the API keeps the decimals for the heat rule)
const deg = (c: number) => `${Math.round(c)}°C`;

export default async function WeatherChip({ tz }: { tz: string }) {
    const weather = await getWeather();
    if (!weather) return null;
    const heat = weather.heatAlert;
    // Icon from the condition (createElement: a looked-up component, not one made during render)
    const icon = createElement(weatherIcon(weather.condition, weather.isDay), { className: "size-4", "aria-hidden": true });

    return (
        <div className="flex flex-wrap items-center gap-2">
            <div className="group relative">
                {/* ---------- Chip ---------- */}
                <button
                    type="button"
                    aria-describedby="weather-details"
                    className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-small font-semibold tabular-nums ring-1 backdrop-blur-sm transition",
                        heat ? "bg-warning text-white ring-white/40" : "bg-white/20 text-white ring-white/25 hover:bg-white/30",
                    )}
                >
                    {heat ? <TriangleAlert className="size-4" aria-hidden /> : icon}
                    {deg(weather.tempC)}
                    <span className="sr-only">, {weather.label}</span>
                </button>

                {/* ---------- Popover (hover / focus; pt-2 keeps the hover area continuous) ---------- */}
                <div
                    id="weather-details"
                    role="tooltip"
                    className="invisible absolute start-0 top-full z-30 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
                >
                    <div className="w-64 rounded-card border border-border bg-surface p-4 text-ink shadow-pop">
                        <p className="flex items-center gap-2 font-semibold">
                            <span className={heat ? "text-warning" : "text-primary-600"}>{icon}</span>
                            {weather.label}
                        </p>
                        {heat && <p className="mt-2 rounded-control bg-warning-soft px-2.5 py-1.5 text-caption font-medium text-warning-ink">Extreme heat — plan outdoor work carefully</p>}
                        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-small">
                            <dt className="text-ink-3">Feels like</dt>
                            <dd className={cn("text-end font-semibold tabular-nums", heat && "text-warning-ink")}>{deg(weather.feelsLikeC)}</dd>
                            <dt className="text-ink-3">Humidity</dt>
                            <dd className="text-end font-semibold tabular-nums">{Math.round(weather.humidity)} %</dd>
                            <dt className="text-ink-3">High / low</dt>
                            <dd className="text-end font-semibold tabular-nums">
                                {deg(weather.highC)} / {deg(weather.lowC)}
                            </dd>
                        </dl>
                        <p className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-caption text-ink-3">
                            <span>Updated {formatTime(weather.observedAt, tz)}</span>
                            {weather.source === "Open-Meteo" ? (
                                <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                                    Weather data by Open-Meteo.com
                                </a>
                            ) : (
                                <span>Weather data by {weather.source}</span>
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* ---------- Heat advice (visible, not only in the popover) ---------- */}
            {heat && (
                <span role="status" className="inline-flex h-8 items-center rounded-full bg-warning-soft px-3 text-caption font-semibold text-warning-ink">
                    Extreme heat — plan outdoor work carefully
                </span>
            )}
        </div>
    );
}
