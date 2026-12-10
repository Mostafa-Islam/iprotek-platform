/**
 * File: features/dashboard/data.ts
 * Purpose: Reads the core dashboard (GET /dashboard/core: locations, people, recent activity — only the sections the
 *          user may see). cache() = one API call per page request, shared by every core widget.
 *          Weather has its own route (GET /dashboard/weather) so a slow provider never delays the core widgets.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cache } from "react";
import { apiGet } from "@/lib/api";
import type { CoreDashboard, WeatherReading } from "./types";

export const getCoreDashboard = cache(async (): Promise<CoreDashboard> => (await apiGet<CoreDashboard>("/dashboard/core")) ?? {});

// Current weather of the company (null = off or unavailable — the widget says so)
export const getWeather = cache(async (): Promise<WeatherReading | null> => (await apiGet<{ weather: WeatherReading | null }>("/dashboard/weather"))?.weather ?? null);
