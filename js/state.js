// =========================================================
// Kleine gedeelde staat: wie is er ingelogd (Supabase auth user + profiel-naam)
// =========================================================
export const state = {
  user: null,      // Supabase auth user object (of null)
  profile: null,    // { id, name } uit de profiles-tabel
};

export function isLoggedIn() {
  return !!state.user;
}
