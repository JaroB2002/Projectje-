// =========================================================
// Supabase configuratie
// Vind deze waarden in je Supabase-project onder:
//   Project Settings > API > Project URL / anon public key
// =========================================================
export const SUPABASE_URL = "https://JOUW-PROJECT-REF.supabase.co";
export const SUPABASE_ANON_KEY = "JOUW-ANON-PUBLIC-KEY";

// Zet hier je eigen Buy Me a Coffee-link (of laat leeg -> "" om de knop te verbergen)
export const BUY_ME_A_COFFEE_URL = "https://www.buymeacoffee.com/jouwnaam";

// Voor de "Exporteren naar Google Drive"-knop. Dit is DEZELFDE OAuth Client ID
// die je ook gebruikte voor "Verder met Google" (zie Google Cloud Console →
// Credentials). Een Client ID is niet geheim — enkel de Client Secret is dat,
// en die staat hier bewust niet in (die hoort enkel in Supabase's dashboard).
// Laat leeg ("") om de knop te verbergen als je dit niet wil aanbieden.
export const GOOGLE_OAUTH_CLIENT_ID = "";
