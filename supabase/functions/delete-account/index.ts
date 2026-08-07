// =========================================================
// Edge Function: delete-account
//
// Twee gebruiksmodi:
// 1. Een ingelogde gebruiker verwijdert zijn EIGEN account (geen body nodig).
// 2. Een ADMIN verwijdert het account van iemand anders — enkel mogelijk als
//    de aanroeper zelf (via zijn JWT) een profiel heeft met is_admin = true.
//    Dat wordt HIER, server-side, geverifieerd met de service_role key
//    (dus niet enkel vertrouwd op wat de client beweert te zijn) — precies
//    om te voorkomen dat iemand zichzelf admin-rechten toe-eigent door de
//    functie rechtstreeks aan te roepen met een verzonnen "ik ben admin"-vlag.
//
// Dit MOET server-side gebeuren: het verwijderen van een auth.users-rij
// vereist de service_role key, die nooit in front-end code mag staan.
//
// Verwacht optioneel in de request-body: { "target_user_id": "<uuid>" }
// Zonder body (of zonder target_user_id): verwijdert de aanroeper zichzelf.
// Met target_user_id: enkel toegestaan als de aanroeper admin is.
//
// Deploy met: supabase functions deploy delete-account
// =========================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Niet ingelogd." }), { status: 401 });
    }

    let targetUserId = null;
    try {
      const body = await req.json();
      if (body && body.target_user_id) targetUserId = body.target_user_id;
    } catch (_e) {
      // Geen (geldige) JSON-body meegestuurd — dat is prima, betekent
      // gewoon "verwijder mezelf".
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    // Client met de ANON key + de meegestuurde JWT: enkel om te verifiëren
    // wie de aanroeper is, geen verhoogde rechten.
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await callerClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Ongeldige sessie." }), { status: 401 });
    }

    // Admin-client met de service_role key: enkel HIER, nooit in de browser.
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    let userIdToDelete = userData.user.id;

    if (targetUserId && targetUserId !== userData.user.id) {
      // Iemand anders verwijderen dan jezelf: dit MOET een admin zijn.
      // Check dit rechtstreeks in de databank met de admin-client (bypassed
      // RLS, dus dit is de echte, betrouwbare waarheid — niet af te leiden
      // uit iets wat de client zelf meestuurt).
      const { data: callerProfile, error: profileError } = await adminClient
        .from("profiles")
        .select("is_admin")
        .eq("id", userData.user.id)
        .single();

      if (profileError || !callerProfile?.is_admin) {
        return new Response(JSON.stringify({ error: "Niet toegestaan: enkel een admin kan een ander account verwijderen." }), { status: 403 });
      }
      userIdToDelete = targetUserId;
    }

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userIdToDelete);
    if (deleteError) {
      return new Response(JSON.stringify({ error: deleteError.message }), { status: 400 });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
