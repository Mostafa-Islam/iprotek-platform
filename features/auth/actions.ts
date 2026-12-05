"use server";
/**
 * File: features/auth/actions.ts
 * Purpose: Login and logout Server Actions.
 *          Login asks the API for a token and keeps it in an httpOnly cookie
 *          (JavaScript in the browser can't read it → safer against XSS).
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { API_URL } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

// What the login form shows after a failed attempt
export type LoginState = { error?: string; email?: string };

// Same rules as the API, so obvious mistakes don't need a request
const loginSchema = z.object({
    email: z.email("Enter a valid email"),
    password: z.string().min(1, "Enter your password"),
});

// Token lifetime = cookie lifetime (must match the API's "8h")
const EIGHT_HOURS = 60 * 60 * 8;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
    const email = String(formData.get("email") ?? "").trim();
    const parsed = loginSchema.safeParse({ email, password: formData.get("password") });

    // Invalid input → show the first message, keep the typed email
    if (!parsed.success) return { error: parsed.error.issues[0].message, email };

    const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
    });

    // 401 = wrong email or password
    if (res.status === 401) return { error: "Wrong email or password", email };
    if (!res.ok) return { error: "Server error, please try again", email };

    const { accessToken } = (await res.json()) as { accessToken: string };

    // Save the token in a cookie the browser sends back on every request
    (await cookies()).set(SESSION_COOKIE, accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // HTTPS only in production
        sameSite: "lax",
        path: "/",
        maxAge: EIGHT_HOURS,
    });

    redirect("/locations/buildings");
}

// Removes the cookie and goes back to the login page
export async function logout() {
    (await cookies()).delete(SESSION_COOKIE);
    redirect("/login");
}
// ---------- Account activation (pending admins set their password) ----------

// What the activation form shows after a failed attempt
export type ActivateState = { error?: string };

// Password policy (same rules as the API)
const activateSchema = z
    .object({
        token: z.string().min(1, "Invalid link"),
        password: z
            .string()
            .min(8, "Password must be at least 8 characters")
            .regex(/[A-Za-z]/, "Password must contain a letter")
            .regex(/\d/, "Password must contain a number"),
        confirm: z.string(),
    })
    .refine((d) => d.password === d.confirm, { message: "Passwords don't match" });

export async function activate(_prev: ActivateState, formData: FormData): Promise<ActivateState> {
    const parsed = activateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const { token, password } = parsed.data;
    const res = await fetch(`${API_URL}/auth/activate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, password }),
    });

    // e.g. "This link is invalid or has expired"
    if (!res.ok) {
        const json = await res.json().catch(() => null);
        return { error: json?.message ?? "Activation failed, please try again" };
    }

    // Account is active → sign in with the new password
    redirect("/login");
}