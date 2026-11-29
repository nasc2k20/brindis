import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const PHOTO_BUCKET = "fotos";

export function hasSupabase() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

let admin: SupabaseClient | null = null;

/**
 * Cliente con service role. SOLO en el servidor: salta RLS, por eso cada
 * acción valida primero el token del invitado (ver lib/guest-access.ts).
 */
export function supabaseAdmin(): SupabaseClient {
  if (!hasSupabase()) throw new Error("Supabase no está configurado");
  admin ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return admin;
}

export function publicPhotoUrl(path: string) {
  return supabaseAdmin().storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}
