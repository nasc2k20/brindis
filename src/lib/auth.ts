import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { DEMO_USER } from "./demo-store";
import { hasSupabase } from "./supabase/server";
import { supabaseAuth } from "./supabase/ssr";

export type SessionUser = { id: string; email: string };

export async function getUser(): Promise<SessionUser | null> {
  // Siempre por petición: el panel nunca debe quedar prerenderizado con datos viejos.
  await connection();
  if (!hasSupabase()) return DEMO_USER;
  const { data } = await (await supabaseAuth()).auth.getUser();
  return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
}

/** Para páginas del panel: sin sesión → al login. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/panel/login");
  return user;
}
