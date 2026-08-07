// =========================================================
// Router — leest de URL-hash, roept de juiste pagina op,
// en houdt de sessie (Supabase Auth) gesynchroniseerd.
// =========================================================
import { supabase } from "./supabaseClient.js";
import { state } from "./state.js";
import { parsePath, navigate, interceptInternalLinks } from "./nav.js";
import { attachChromeListeners, injectFeedbackWidget } from "./chrome.js";
import { toast } from "./helpers.js";
import * as db from "./db.js";
import { setPageMeta } from "./seo.js";
import { showConfirm } from "./modal.js";
import {
  pageLanding, pageRegister, pageLogin, pageDashboard, pageEventForm,
  pageEventDetail, pageAttendees, pageProfile, pageContact, pageStatic,
  pageInvite, pageInviteThanks, pageResetPassword, pageAdmin, pageNotFound,
} from "./pages.js";

let booted = false;

async function syncSessionFromSupabase(session) {
  if (session?.user) {
    state.user = session.user;
    try {
      state.profile = await db.getProfile(session.user.id);
    } catch (err) {
      // Profiel-rij bestaat nog niet (bv. net na registratie, trigger nog bezig) — val terug op e-mail.
      state.profile = { id: session.user.id, name: session.user.email };
    }
  } else {
    state.user = null;
    state.profile = null;
  }
}

async function dispatch() {
  if (!booted) {
    document.getElementById("app").innerHTML = `
      <div class="min-h-screen flex items-center justify-center">
        <div class="animate-pulse text-gray-400">Laden…</div>
      </div>`;
    return;
  }

  const path = parsePath();
  const parts = path.split("/").filter(Boolean);

  if (parts.length === 0) {
    setPageMeta(null, "Maak in enkele minuten een gratis online aanwezigheidslijst voor je feest, verjaardag, BBQ, huiswarming of bedrijfsevent. Verstuur 1 link, en je gasten laten zelf weten of ze komen.");
    pageLanding();
  }
  else if (parts[0] === "register") {
    setPageMeta("Registreren", "Maak gratis een account aan op aanwezig.be en begin meteen met het verzamelen van aanwezigheden voor je evenement.");
    pageRegister();
  }
  else if (parts[0] === "login") {
    setPageMeta("Log in", "Log in op je aanwezig.be-account.");
    pageLogin();
  }
  else if (parts[0] === "contact") {
    setPageMeta("Contact", "Vraag of feedback over aanwezig.be? Neem contact op via het formulier.");
    pageContact();
  }
  else if (parts[0] === "privacy") {
    setPageMeta("Privacybeleid", "Hoe aanwezig.be omgaat met je gegevens.");
    pageStatic("Privacybeleid", [
      "We bewaren enkel de gegevens die nodig zijn om aanwezig.be te laten werken: je naam en e-mailadres, de evenementen die je aanmaakt, en de reacties van je gasten (naam, of ze komen, en een eventuele opmerking).",
      "Je gegevens worden veilig bewaard en zijn nooit zomaar voor iedereen zichtbaar. Enkel jij kan de lijst van aanwezigen van jouw eigen evenementen inzien — niemand anders krijgt daar toegang toe.",
      "De deel-link van een evenement werkt als een sleutel: wie de link heeft, kan een reactie achterlaten. Deel je link dus enkel met wie je effectief wil uitnodigen.",
      "We verkopen jouw gegevens nooit door aan derden. Wil je je gegevens laten verwijderen? Dat kan via je profielpagina, of stuur ons een bericht via het contactformulier.",
    ]);
  }
  else if (parts[0] === "voorwaarden") {
    setPageMeta("Gebruiksvoorwaarden", "De gebruiksvoorwaarden van aanwezig.be.");
    pageStatic("Gebruiksvoorwaarden", [
      "Door aanwezig.be te gebruiken ga je akkoord met een normaal, verantwoord gebruik van het platform.",
      "Gebruik geen gegevens van anderen zonder hun toestemming, en gebruik het platform niet om ongewenste berichten te versturen of om schade te berokkenen aan anderen.",
      "Je bent zelf verantwoordelijk voor wat je in je evenementen en berichten deelt. We behouden ons het recht voor om accounts die misbruik maken van het platform te verwijderen.",
      "We doen ons best om aanwezig.be steeds beschikbaar en correct te laten werken, maar kunnen geen volledige garantie geven op ononderbroken beschikbaarheid.",
    ]);
  }
  else if (parts[0] === "reset-wachtwoord") {
    setPageMeta("Nieuw wachtwoord instellen");
    pageResetPassword();
  }
  else if (parts[0] === "uitnodiging" && parts[1] && parts[2] === "bedankt" && parts[3]) { setPageMeta("Bedankt"); pageInviteThanks(parts[1], parts[3]); }
  else if (parts[0] === "uitnodiging" && parts[1] && parts[2] === "bedankt") { setPageMeta("Bedankt"); pageInviteThanks(parts[1]); }
  else if (parts[0] === "uitnodiging" && parts[1] && parts[2] === "wijzig" && parts[3]) { setPageMeta("Wijzig je antwoord"); pageInvite(parts[1], parts[3]); }
  else if (parts[0] === "uitnodiging" && parts[1]) { setPageMeta("Uitnodiging"); pageInvite(parts[1]); }
  else if (parts[0] === "dashboard") {
    setPageMeta("Dashboard");
    if (parts.length === 1) pageDashboard();
    else if (parts[1] === "nieuw") pageEventForm(null);
    else if (parts[1] === "profiel") pageProfile();
    else if (parts[1] === "admin") pageAdmin();
    else if (parts[1] === "event" && parts[2] && parts[3] === "bewerken") pageEventForm(parts[2]);
    else if (parts[1] === "event" && parts[2] && parts[3] === "aanwezigheden" && parts[4]) pageAttendees(parts[2], parts[4]);
    else if (parts[1] === "event" && parts[2] && parts[3] === "aanwezigheden") pageAttendees(parts[2]);
    else if (parts[1] === "event" && parts[2]) pageEventDetail(parts[2]);
    else pageDashboard();
  }
  else { setPageMeta("Pagina niet gevonden"); pageNotFound(); }

  window.scrollTo(0, 0);
}

window.addEventListener("popstate", dispatch);
window.addEventListener("routechange", dispatch);

(async function boot() {
  try {
    const session = await db.getSession();
    await syncSessionFromSupabase(session);
  } catch (err) {
    console.error("Kon sessie niet ophalen:", err);
  }
  booted = true;

  // Deze mogen maar 1x geregistreerd/aangemaakt worden, dus buiten dispatch() houden.
  attachChromeListeners(async () => {
    if (state.user?.is_anonymous) {
      const sure = await showConfirm({
        title: "Uitloggen als gast?",
        message: "Je gebruikt een gast-demo zonder e-mailadres of wachtwoord. Als je nu uitlogt, kan je NOOIT meer terug bij je evenementen — er is geen manier om opnieuw in te loggen op dit gast-account.\n\nMaak liever eerst een echt account aan via je profielpagina.",
        confirmText: "Toch uitloggen en alles verliezen",
        danger: true,
      });
      if (!sure) return;
    } else {
      if (!(await showConfirm({ title: "Uitloggen?", message: "Je moet dan opnieuw inloggen om je evenementen te beheren.", confirmText: "Ja, uitloggen" }))) return;
    }
    try { await db.signOut(); } catch (err) { /* sessie wordt hoe dan ook lokaal gewist */ }
    navigate("/");
    toast("Je bent uitgelogd.");
  });
  injectFeedbackWidget();
  interceptInternalLinks();

  // Blijf de sessie live volgen (bv. na login/logout in een ander tabblad,
  // en cruciaal: na een OAuth-redirect zoals "Verder met Google", waarbij
  // Supabase de sessie pas na de terugkeer op de pagina detecteert).
  supabase.auth.onAuthStateChange(async (_event, session) => {
    const previousUserId = state.user?.id || null;
    const newUserId = session?.user?.id || null;

    if (previousUserId === newUserId) {
      // Supabase vernieuwt de sessie-token automatisch zodra je terugkeert
      // naar dit tabblad — dat is GEEN echte login/logout. Als we hier
      // zouden herrenderen, verlies je elk formulier dat je net aan het
      // invullen was zodra je even naar een ander tabblad wisselt. Dus:
      // enkel de interne sessie-gegevens bijwerken, niets herbouwen.
      if (session?.user) state.user = session.user;
      return;
    }

    const hadNoSessionBefore = !state.user;
    await syncSessionFromSupabase(session);

    const path = parsePath();
    const onPublicAuthPage = ["/", "/login", "/register"].includes(path);
    if (session?.user && hadNoSessionBefore && onPublicAuthPage) {
      // Net ingelogd (bv. via Google) terwijl we op een publieke pagina
      // stonden: spring automatisch door naar het dashboard.
      navigate("/dashboard");
    } else {
      dispatch();
    }
  });

  dispatch();
})();
