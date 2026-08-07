// =========================================================
// Databank-laag — elke Supabase-query staat hier, en nergens anders.
// De rest van de app roept enkel deze functies aan.
// =========================================================
import { supabase } from "./supabaseClient.js";
import { genCode, slugify } from "./helpers.js";
import { state } from "./state.js";

/* ---------- AUTH ---------- */

export async function signUp(name, email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signInAnonymously() {
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return data;
}

// Zet een gast-account (anonieme login) om in een echt account met e-mail + wachtwoord.
// Alle evenementen die de gast al aanmaakte blijven behouden (zelfde owner_id).
export async function upgradeAnonymousAccount(email, password, name) {
  const { data, error } = await supabase.auth.updateUser({
    email,
    password,
    data: { name },
  });
  if (error) throw error;
  return data;
}

export async function updateEmail(newEmail) {
  const { data, error } = await supabase.auth.updateUser({ email: newEmail });
  if (error) throw error;
  return data;
}

export async function updatePassword(newPassword) {
  const { data, error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  return data;
}

// "Wachtwoord vergeten" — dit werkt via Supabase's eigen ingebouwde
// transactionele e-mail (dus geen Resend of andere maildienst nodig, dit
// draait los van de app-eigen e-mailfuncties). Supabase stuurt een link naar
// het e-mailadres; wie daarop klikt komt op /reset-wachtwoord terecht met
// een tijdelijke sessie, en kan dan meteen updatePassword() hierboven
// gebruiken om een nieuw wachtwoord in te stellen.
export async function requestPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin + "/reset-wachtwoord",
  });
  if (error) throw error;
}

// Roept een Supabase Edge Function aan die het account (en, via de foreign
// keys, al zijn evenementen en aanwezigen) definitief verwijdert. Dit MOET
// via een Edge Function lopen — de anon key mag nooit accounts verwijderen.
// Zie sql/delete-account-function/ voor de functiecode en README.md voor
// hoe je 'm deployt.
export async function deleteMyAccount() {
  const { error } = await supabase.functions.invoke("delete-account");
  if (error) throw error;
}

export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    // Altijd naar de root redirecten, nooit naar location.pathname: nu
    // routes echte paden zijn (i.p.v. hash-fragmenten) kan dat pad van
    // alles zijn (bv. /login of /register), en Supabase levert de
    // sessie-token terug als een #-fragment op deze exacte URL. De
    // navigatie naar /dashboard gebeurt in router.js zodra de sessie
    // effectief binnenkomt.
    options: { redirectTo: location.origin + "/" },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return data.subscription;
}

/* ---------- PROFILES ---------- */

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, is_admin")
    .eq("id", userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfileName(userId, name) {
  const { error } = await supabase.from("profiles").update({ name }).eq("id", userId);
  if (error) throw error;
}

/* ---------- EVENTS ---------- */

// Geeft events terug waar de gebruiker eigenaar OF mede-organisator van is.
// Elk event krijgt een `isOwner`-vlag mee zodat de UI kan tonen wie de
// eigenlijke organisator is.
export async function listEventsForOwner(userId) {
  const { data: owned, error: ownedError } = await supabase
    .from("events")
    .select("*")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  if (ownedError) throw ownedError;

  const { data: collabRows, error: collabError } = await supabase
    .from("event_collaborators")
    .select("event_id")
    .eq("user_id", userId);
  if (collabError) throw collabError;

  const collabEventIds = collabRows.map((r) => r.event_id);
  let shared = [];
  if (collabEventIds.length > 0) {
    const { data, error } = await supabase.from("events").select("*").in("id", collabEventIds);
    if (error) throw error;
    shared = data;
  }

  const ownedTagged = owned.map((e) => ({ ...e, isOwner: true }));
  const sharedTagged = shared.map((e) => ({ ...e, isOwner: false }));
  return [...ownedTagged, ...sharedTagged].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

// Geeft null terug als de gebruiker geen eigenaar of mede-organisator is.
export async function getEventById(id, userId) {
  const { data: ev, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!ev) return null;
  if (ev.owner_id === userId) return { ...ev, isOwner: true };

  const { data: collab, error: collabError } = await supabase
    .from("event_collaborators")
    .select("id")
    .eq("event_id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (collabError) throw collabError;
  return collab ? { ...ev, isOwner: false } : null;
}

export async function getEventByCode(code) {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createEvent(ownerId, { title, place, datetime, description }) {
  const payload = {
    owner_id: ownerId,
    title,
    place: place || null,
    event_datetime: datetime || null,
    description: description || null,
    slug: slugify(title),
    code: genCode(),
  };
  const { data, error } = await supabase.from("events").insert(payload).select().single();
  if (error) throw error;
  return data;
}

// Maakt een kopie van een bestaand event (nieuwe deel-link/code), zonder de
// aanwezigen mee over te nemen — handig voor terugkerende feestjes.
export async function duplicateEvent(id, ownerId) {
  const original = await getEventById(id, ownerId);
  if (!original) throw new Error("Evenement niet gevonden.");
  return createEvent(ownerId, {
    title: original.title + " (kopie)",
    place: original.place,
    datetime: original.event_datetime,
    description: original.description,
  });
}

// RLS staat dit enkel toe voor de eigenaar zelf of een mede-organisator —
// filteren op id is voldoende, de databank verwerpt ongeautoriseerde updates.
export async function updateEvent(id, { title, place, datetime, description }) {
  const payload = {
    title,
    place: place || null,
    event_datetime: datetime || null,
    description: description || null,
    slug: slugify(title),
  };
  const { data, error } = await supabase
    .from("events")
    .update(payload)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteEvent(id, ownerId) {
  const { error } = await supabase.from("events").delete().eq("id", id).eq("owner_id", ownerId);
  if (error) throw error;
}

/* ---------- MEDE-ORGANISATORS ---------- */

export async function listCollaborators(eventId) {
  const { data, error } = await supabase
    .from("event_collaborators")
    .select("id, user_id, created_at")
    .eq("event_id", eventId);
  if (error) throw error;
  // Namen erbij ophalen (aparte call, profiles is publiek leesbaar).
  const withNames = await Promise.all(
    data.map(async (row) => {
      try {
        const profile = await getProfile(row.user_id);
        return { ...row, name: profile.name };
      } catch (err) {
        return { ...row, name: "Onbekend" };
      }
    })
  );
  return withNames;
}

// Zoekt de gebruiker op via e-mailadres (via de find_user_by_email-functie,
// die nooit e-mailadressen teruggeeft) en voegt hem toe als mede-organisator.
export async function addCollaboratorByEmail(eventId, email) {
  const { data: found, error: rpcError } = await supabase.rpc("find_user_by_email", { lookup_email: email });
  if (rpcError) throw rpcError;
  if (!found || found.length === 0) {
    throw new Error("Geen account gevonden met dat e-mailadres. Diegene moet eerst zelf een account aanmaken.");
  }
  const user = found[0];
  const { error } = await supabase.from("event_collaborators").insert({ event_id: eventId, user_id: user.id });
  if (error) {
    if (error.code === "23505") throw new Error("Deze persoon is al mede-organisator.");
    throw error;
  }
  return user;
}

export async function removeCollaborator(collaboratorRowId) {
  const { error } = await supabase.from("event_collaborators").delete().eq("id", collaboratorRowId);
  if (error) throw error;
}

/* ---------- ATTENDEES ---------- */

export async function listAttendees(eventId) {
  const { data, error } = await supabase
    .from("attendees")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

// Telt aanwezig / kan_niet / in_afwachting voor een lijst van events in 1 query,
// zodat het dashboard niet 1 query per event-kaart moet doen.
export async function countsForEvents(eventIds) {
  const map = {};
  eventIds.forEach((id) => (map[id] = { aanwezig: 0, kanniet: 0, afwachting: 0, aanwezigPersonen: 0 }));
  if (eventIds.length === 0) return map;

  const { data, error } = await supabase
    .from("attendees")
    .select("event_id, status, guest_count")
    .in("event_id", eventIds);
  if (error) throw error;

  data.forEach((row) => {
    const bucket = map[row.event_id];
    if (!bucket) return;
    const count = row.guest_count || 1;
    if (row.status === "aanwezig") { bucket.aanwezig++; bucket.aanwezigPersonen += count; }
    else if (row.status === "kan_niet") bucket.kanniet++;
    else bucket.afwachting++;
  });
  return map;
}

// Geeft de aangemaakte rij terug (incl. edit_token), zodat de gast nadien
// zijn eigen antwoord kan terugvinden en wijzigen.
export async function addAttendee(eventId, { name, status, opmerking, guestCount, email }) {
  const { data, error } = await supabase
    .from("attendees")
    .insert({
      event_id: eventId, name, status,
      opmerking: opmerking || null,
      guest_count: guestCount || 1,
      email: email || null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getAttendeeByToken(token) {
  const { data, error } = await supabase
    .from("attendees")
    .select("*")
    .eq("edit_token", token)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Wijzigt een bestaand antwoord. De databank-trigger houdt automatisch
// previous_status en updated_at bij als de status effectief verandert.
export async function updateAttendeeStatus(token, { name, status, opmerking, guestCount, email }) {
  const { data, error } = await supabase
    .from("attendees")
    .update({
      name, status,
      opmerking: opmerking || null,
      guest_count: guestCount || 1,
      email: email || null,
    })
    .eq("edit_token", token)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* ---------- ADMIN (enkel zichtbaar/bruikbaar als profiles.is_admin = true) ---------- */

export async function getAdminStats() {
  const [{ count: userCount }, { count: eventCount }, attendeesRes] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("events").select("id", { count: "exact", head: true }),
    supabase.from("attendees").select("guest_count, status"),
  ]);
  const attendees = attendeesRes.data || [];
  const totalRsvps = attendees.length;
  const totalPeople = attendees
    .filter((a) => a.status === "aanwezig")
    .reduce((sum, a) => sum + (a.guest_count || 1), 0);
  return { userCount: userCount || 0, eventCount: eventCount || 0, totalRsvps, totalPeople };
}

export async function listRecentFeedback(limit) {
  const { data, error } = await supabase
    .from("feedback")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit || 20);
  if (error) throw error;
  return data;
}

export async function listRecentMessages(limit) {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit || 20);
  if (error) throw error;
  return data;
}

// Voor troubleshooting: een event opzoeken op titel of code, ongeacht wie
// de eigenaar is (werkt enkel voor een admin dankzij de RLS-policy erboven
// — voor events was select toch al publiek, dit is dus vooral een gemak).
export async function adminSearchEvents(query) {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .or(`title.ilike.%${query}%,code.ilike.%${query}%`)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data;
}

export async function adminListUsers() {
  const { data, error } = await supabase.rpc("admin_list_users");
  if (error) throw error;
  return data;
}

// Verwijdert het account van EEN ANDER account (enkel bruikbaar door een
// admin — server-side geverifieerd in de delete-account Edge Function,
// niet enkel hier client-side).
export async function adminDeleteUser(targetUserId) {
  const { error } = await supabase.functions.invoke("delete-account", {
    body: { target_user_id: targetUserId },
  });
  if (error) throw error;
}

export async function removeAttendee(id) {
  const { error } = await supabase.from("attendees").delete().eq("id", id);
  if (error) throw error;
}

// Enkel zichtbaar voor de host — bv. "zit aan tafel 4". Raakt bewust de
// status niet aan, dus de gast ziet dit nooit als een "gewijzigd antwoord".
export async function updateAttendeeHostNote(attendeeId, hostNote) {
  const { error } = await supabase.from("attendees").update({ host_note: hostNote || null }).eq("id", attendeeId);
  if (error) throw error;
}

/* ---------- CONTACT ---------- */

export async function sendContactMessage(name, email, message) {
  const { error } = await supabase.from("messages").insert({ name, email, message });
  if (error) throw error;
}

export async function sendFeedback(message, email) {
  const { error } = await supabase.from("feedback").insert({
    message,
    email: email || null,
    page: location.hash || "/",
    user_id: state.user?.id || null,
  });
  if (error) throw error;
}
