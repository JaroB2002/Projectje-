// =========================================================
// Edge Function: delete-account
//
// Laat een ingelogde gebruiker zijn EIGEN account verwijderen.
// Dit MOET server-side gebeuren: het verwijderen van een auth.users-rij
// vereist de service_role key, die nooit in front-end code mag staan.
//
// Wat er gebeurt:
// 1. Leest de JWT van de ingelogde gebruiker uit de Authorization-header
// 2. Zoekt op wie die gebruiker is (met de ANON key — enkel om de JWT te
//    verifiëren, geen verhoogde rechten hier)
// 3. Verwijdert die gebruiker met de admin-API (service_role key)
// 4. Dankzij "on delete cascade" in het schema verdwijnen automatisch ook
//    zijn profiel, evenementen en aanwezigen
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
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userData.user.id);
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
