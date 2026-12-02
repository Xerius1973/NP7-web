// Olympien — export et suppression de compte (RGPD : droit d'accès, de portabilité et d'effacement)
// Déploiement : supabase functions deploy np7-account   (la vérification JWT reste activée)
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://xerius1973.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Connexion Olympien requise." }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return json({ error: "Configuration serveur incomplète." }, 500);

    // 1) identifier l'utilisateur à partir de son jeton (jamais à partir du corps de la requête)
    const asUser = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await asUser.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Session invalide. Reconnecte-toi." }, 401);
    const user = authData.user;

    const body = await req.json().catch(() => ({}));
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

    if (body?.action === "export") {
      const [data, entitlement, purchases, consents] = await Promise.all([
        admin.from("np7_user_data").select("data,updated_at").eq("user_id", user.id).maybeSingle(),
        admin.from("np7_entitlements").select("plan,expires_at,active,updated_at").eq("user_id", user.id).maybeSingle(),
        admin.from("np7_purchases").select("plan,amount_total,currency,payment_status,paid_at").eq("user_id", user.id),
        admin.from("np7_consents").select("version,consented_at").eq("user_id", user.id),
      ]);
      return json({
        exported_at: new Date().toISOString(),
        account: { id: user.id, email: user.email, created_at: user.created_at, last_sign_in_at: user.last_sign_in_at },
        data: data.data ?? null,
        entitlement: entitlement.data ?? null,
        purchases: purchases.data ?? [],
        consents: consents.data ?? [],
      });
    }

    if (body?.action === "delete") {
      if (body?.confirm !== "SUPPRIMER") return json({ error: "Confirmation manquante." }, 400);
      // données de santé et consentements : effacés
      const d1 = await admin.from("np7_user_data").delete().eq("user_id", user.id);
      const d2 = await admin.from("np7_consents").delete().eq("user_id", user.id);
      const d3 = await admin.from("np7_entitlements").delete().eq("user_id", user.id);
      // achats : conservés pour les obligations comptables, mais détachés de la personne
      const d4 = await admin.from("np7_purchases").update({ user_id: null }).eq("user_id", user.id);
      const failed = [d1, d2, d3, d4].find((r) => r.error);
      if (failed) { console.error("Delete step failed", failed.error?.message); return json({ error: "Suppression incomplète, réessaie." }, 500); }
      const { error: delError } = await admin.auth.admin.deleteUser(user.id);
      if (delError) { console.error("Delete user failed", delError.message); return json({ error: "Suppression du compte impossible, réessaie." }, 500); }
      return json({ deleted: true });
    }

    return json({ error: "Action inconnue." }, 400);
  } catch (error) {
    console.error("np7-account error", error);
    return json({ error: "Erreur serveur." }, 500);
  }
});
