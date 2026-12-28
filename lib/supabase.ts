import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY env vars"
  );
}

export const ECHEC = "sanemi-echec";

// Toute écriture refusée ou coupée est signalée à l'écran (voir Bandeau) :
// avant, elle disparaissait sans un mot.
const fetchSignale: typeof fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  const ecriture = !["GET", "HEAD"].includes((init?.method ?? "GET").toUpperCase()) && /\/(rest|storage)\/v1\//.test(url);
  const signaler = (detail: string) => {
    if (ecriture && typeof window !== "undefined") window.dispatchEvent(new CustomEvent(ECHEC, { detail }));
  };
  try {
    const res = await fetch(input, init);
    if (!res.ok) signaler("Pas enregistré, le serveur a refusé");
    return res;
  } catch (e) {
    signaler("Pas enregistré, vérifie ta connexion");
    throw e;
  }
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, { global: { fetch: fetchSignale } });
