import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DEMO_ROLE_COOKIE, demoUserFor } from "./demo-store";
import { hasSupabase, supabaseAdmin } from "./supabase/server";
import { supabaseAuth } from "./supabase/ssr";
import type { Role, SessionUser } from "./types";

export type AuthState =
  | { status: "anon" }
  | { status: "no-access"; email: string } // tiene cuenta pero no perfil en `profiles`
  | { status: "ok"; user: SessionUser };

export async function getAuth(): Promise<AuthState> {
  // Siempre por petición: el panel nunca debe quedar prerenderizado con datos viejos.
  await connection();
  if (!hasSupabase()) {
    const role = (await cookies()).get(DEMO_ROLE_COOKIE)?.value === "cliente" ? "cliente" : "admin";
    return { status: "ok", user: demoUserFor(role) };
  }
  const { data } = await (await supabaseAuth()).auth.getUser();
  if (!data.user) return { status: "anon" };
  const { data: profile } = await supabaseAdmin()
    .from("profiles")
    .select("role, name")
    .eq("user_id", data.user.id)
    .maybeSingle<{ role: Role; name: string }>();
  const email = data.user.email ?? "";
  if (!profile) return { status: "no-access", email };
  return { status: "ok", user: { id: data.user.id, email, name: profile.name || email, role: profile.role } };
}

export async function getUser(): Promise<SessionUser | null> {
  const a = await getAuth();
  return a.status === "ok" ? a.user : null;
}

/** Para páginas del panel: sin sesión → login; sin perfil → aviso. */
export async function requireUser(): Promise<SessionUser> {
  const a = await getAuth();
  if (a.status === "anon") redirect("/panel/login");
  if (a.status === "no-access") redirect("/panel/sin-acceso");
  return a.user;
}

/** Páginas solo para administradores: un cliente vuelve a su lista de bodas. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/panel");
  return user;
}
