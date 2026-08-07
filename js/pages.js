// =========================================================
// Alle pagina's van de app
// =========================================================
import { esc, fmtDate, fmtTime, copyToClipboard, shareUrl, toast, passwordIssue, statusLabel, mapsUrl, mapsEmbedUrl, downloadIcs, downloadAttendeesCsv, buildAttendeesCsv, slugify, isLikelySpam, checkCooldown, setCooldown } from "./helpers.js";
import { shell, logoSvg, ICONS, testBanner } from "./chrome.js";
import { navigate } from "./nav.js";
import { state, isLoggedIn } from "./state.js";
import * as db from "./db.js";
import { injectFaqSchema } from "./seo.js";
import { showConfirm } from "./modal.js";
import { GOOGLE_OAUTH_CLIENT_ID } from "./config.js";
import { exportCsvToGoogleDrive } from "./googleDrive.js";

const app = () => document.getElementById("app");

const GOOGLE_ICON = `<svg class="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 01-2.4 3.63v3h3.87c2.27-2.09 3.58-5.17 3.58-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0012 24z"/><path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 014.9 12c0-.79.14-1.56.37-2.28V6.61H1.27A12 12 0 000 12c0 1.94.46 3.77 1.27 5.39l4-3.11z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 001.27 6.61l4 3.11C6.22 6.86 8.87 4.75 12 4.75z"/></svg>`;

function attachGoogleButton() {
  const btn = document.getElementById("googleAuthBtn");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    try {
      await db.signInWithGoogle();
      // De pagina navigeert weg naar Google; niets meer te doen hier.
    } catch (err) {
      toast(err.message || "Inloggen met Google is niet gelukt.", "error");
      btn.disabled = false;
    }
  });
}

/* =========================================================
   LANDING
   ========================================================= */
export function pageLanding() {
  const html = `
  <section class="relative mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-14 items-center overflow-hidden">
    <div>
      <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-4 relative inline-block">
        Nr. 001 &middot; Aanwezigheidslijst
        <span class="absolute -right-3 -top-2 h-1.5 w-1.5 rounded-full bg-amber/70"></span>
      </p>
      <h1 class="heading text-5xl sm:text-6xl font-semibold text-ink leading-[1.05]">
        Wie komt er<br/><span class="italic text-coral">écht</span> opdagen?
      </h1>
      <p class="mt-6 max-w-lg text-ink/60 text-lg leading-relaxed">
        Een feestje, verjaardag, BBQ of bedrijfsevent organiseren kost al genoeg werk. Met aanwezig.be stuur je één link rond, en je gasten duiden zelf aan of ze komen. Jij weet meteen hoeveel stoelen en drank je nodig hebt.
      </p>
      <div class="mt-9 flex flex-col items-start gap-4">
        <div class="flex items-center gap-3">
          <a href="/register" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3.5 rounded-full">Maak een account</a>
          <a href="#waarom" class="btn text-ink font-semibold px-6 py-3.5 rounded-full border-2 border-ink/10 hover:border-ink/30">Lees meer</a>
        </div>
        <p class="text-sm text-ink/50">Al een account? <a href="/login" class="text-teal font-semibold underline">Log hier in</a></p>
        <button id="tryDemoBtn" class="text-sm font-semibold text-ink/50 hover:text-teal underline decoration-dotted underline-offset-4">Probeer eerst gratis een demo-evenement — geen account nodig</button>
      </div>
    </div>

    <div class="relative flex justify-center lg:justify-end">
      <div class="hero-card ticket w-full max-w-sm p-7" style="--ticket-bg:#FBF6EC; --notch-top:64%;">
        <div class="flex items-center justify-between">
          <span class="font-mono-tix text-[11px] tracking-widest uppercase text-ink/40">Uitnodiging</span>
          <span class="wax-seal h-9 w-9 rounded-full flex items-center justify-center text-white"><svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd"/></svg></span>
        </div>
        <h3 class="heading text-2xl text-ink mt-4">Housewarming bij Sofie</h3>
        <p class="text-sm text-ink/50 mt-1">Zaterdag 12 september &middot; 19:00</p>

        <div class="mt-6">
          <p class="text-xs font-semibold text-ink/40 uppercase tracking-wide mb-2">Jouw naam</p>
          <div class="border-b-2 border-ink/15 pb-2 font-heading italic text-ink/70">Marie Van Dijck</div>
        </div>

        <div class="mt-6 ticket-stub-divider pt-5 flex items-center gap-3">
          <span class="flex-1 text-center text-sm font-semibold py-2.5 rounded-full bg-teal text-white">Ja, ik kom!</span>
          <span class="flex-1 text-center text-sm font-semibold py-2.5 rounded-full border-2 border-ink/10 text-ink/40">Kan niet</span>
        </div>
      </div>
      <div class="absolute -top-3 -right-3 text-coral rotate-12 hidden sm:block">${ICONS.confetti}</div>
    </div>
  </section>


  <section class="bg-mist py-16">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">
      <div class="max-w-xl">
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-3">Herkenbaar?</p>
        <h2 class="heading text-3xl sm:text-4xl font-semibold text-ink">Organiseren is leuk.<br/>Achter mensen aanlopen niet.</h2>
      </div>
      <div class="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <span class="h-9 w-9 rounded-full bg-coral/10 text-coral flex items-center justify-center">${ICONS.cross}</span>
          <h3 class="heading text-lg text-ink mt-3">Verspreid over 5 chatgroepen</h3>
          <p class="text-sm text-ink/55 mt-1.5 leading-relaxed">Wie zei nu ja, wie zei nog niks? Je scrollt door WhatsApp, sms en Messenger om het bij elkaar te zoeken.</p>
        </div>
        <div>
          <span class="h-9 w-9 rounded-full bg-coral/10 text-coral flex items-center justify-center">${ICONS.cross}</span>
          <h3 class="heading text-lg text-ink mt-3">Geen idee hoeveel je nodig hebt</h3>
          <p class="text-sm text-ink/55 mt-1.5 leading-relaxed">Zonder duidelijk totaal koop je op goed geluk — en dat is bijna nooit precies genoeg.</p>
        </div>
        <div>
          <span class="h-9 w-9 rounded-full bg-coral/10 text-coral flex items-center justify-center">${ICONS.cross}</span>
          <h3 class="heading text-lg text-ink mt-3">"Ik kom wel gewoon"</h3>
          <p class="text-sm text-ink/55 mt-1.5 leading-relaxed">Tot diegene op de dag zelf toch niet opdaagt — of net wel, zonder dat je het zag aankomen.</p>
        </div>
      </div>
    </div>
  </section>


  <section id="waarom" class="py-20 mt-2">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
      <div>
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-3">Waarom dit bestaat</p>
        <h2 class="heading text-3xl sm:text-4xl font-semibold text-ink">Jij hoeft niemand meer te bellen.</h2>
        <p class="mt-3 text-ink/60">Geen bericht per bericht meer opvolgen wie er komt en met hoeveel, geen eindeloze polls in een groep. Iedereen geeft het zelf door via de link, en jij hebt in één oogopslag een actueel overzicht.</p>
        <div class="mt-8 space-y-4">
          <div class="border-l-2 border-coral/30 pl-4">
            <span class="font-mono-tix text-xs text-coral">01</span>
            <h3 class="heading text-lg text-ink mt-1">Eén unieke link</h3>
            <p class="text-sm text-ink/60 mt-1 leading-relaxed">Maak je evenement aan, en je krijgt een eigen link om te delen met vrienden en familie. <a href="/register" class="text-coral font-semibold">Bekijk een voorbeeld &rarr;</a></p>
          </div>
          <div class="border-l-2 border-teal/30 pl-4">
            <span class="font-mono-tix text-xs text-teal">02</span>
            <h3 class="heading text-lg text-ink mt-1">Gasten doen het zelf</h3>
            <p class="text-sm text-ink/60 mt-1 leading-relaxed">Iedereen duidt via de link zelf aan of ze wel of niet komen. Jij ziet alles live binnenkomen op je dashboard.</p>
          </div>
        </div>
      </div>

      <div class="flex justify-center lg:justify-end">
        <svg viewBox="0 0 320 300" class="w-full max-w-sm" style="max-width: 384px;" fill="none">
          <rect x="20" y="10" width="280" height="280" rx="20" fill="white" stroke="#1C2321" stroke-opacity="0.08" stroke-width="2"/>
          <rect x="20" y="10" width="280" height="52" rx="20" fill="#0E3F3A"/>
          <rect x="20" y="42" width="280" height="20" fill="#0E3F3A"/>
          <circle cx="46" cy="36" r="9" fill="#FBF6EC" opacity="0.9"/>
          <rect x="64" y="30" width="90" height="7" rx="3.5" fill="#FBF6EC" opacity="0.6"/>
          <rect x="64" y="41" width="60" height="6" rx="3" fill="#FBF6EC" opacity="0.35"/>

          <circle cx="46" cy="100" r="14" fill="#E4EFEA"/>
          <rect x="70" y="93" width="120" height="8" rx="4" fill="#1C2321" opacity="0.75"/>
          <rect x="70" y="107" width="70" height="6" rx="3" fill="#1C2321" opacity="0.3"/>
          <circle cx="264" cy="100" r="15" fill="#0E3F3A"/>
          <path d="M257 100l5 5 10-10" stroke="#FBF6EC" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>

          <circle cx="46" cy="152" r="14" fill="#FCEFD9"/>
          <rect x="70" y="145" width="100" height="8" rx="4" fill="#1C2321" opacity="0.75"/>
          <rect x="70" y="159" width="55" height="6" rx="3" fill="#1C2321" opacity="0.3"/>
          <circle cx="264" cy="152" r="15" fill="#F2A73B"/>
          <text x="264" y="157" font-family="IBM Plex Mono, monospace" font-size="15" fill="white" text-anchor="middle">?</text>

          <circle cx="46" cy="204" r="14" fill="#FBE3E1"/>
          <rect x="70" y="197" width="110" height="8" rx="4" fill="#1C2321" opacity="0.75"/>
          <rect x="70" y="211" width="65" height="6" rx="3" fill="#1C2321" opacity="0.3"/>
          <circle cx="264" cy="204" r="15" fill="#E2574B"/>
          <path d="M258 198l12 12M270 198l-12 12" stroke="#FBF6EC" stroke-width="2.4" stroke-linecap="round"/>

          <rect x="40" y="240" width="240" height="30" rx="15" fill="#FBF6EC" stroke="#1C2321" stroke-opacity="0.1" stroke-width="1.5" stroke-dasharray="3 4"/>
          <text x="160" y="259" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="1" fill="#1C2321" fill-opacity="0.4" text-anchor="middle">3 REACTIES BINNEN</text>
        </svg>
      </div>
    </div>
  </section>


  <section class="bg-mist py-20">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">
      <div class="max-w-lg">
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-3">Voor elk moment</p>
        <h2 class="heading text-3xl sm:text-4xl font-semibold text-ink">Van verjaardag tot bedrijfsfeest</h2>
        <p class="mt-3 text-ink/60">Elk evenement waarbij je wil weten wie er komt, is een goede match — in heel Vlaanderen en België.</p>
      </div>
      <div class="mt-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
        <div class="text-center hover:-translate-y-1 transition-transform">
          <div class="mx-auto h-16 w-16 rounded-2xl bg-coral/10 flex items-center justify-center text-coral">${ICONS.cake}</div>
          <p class="text-sm text-ink/70 mt-2 font-medium">Verjaardagen</p>
        </div>
        <div class="text-center hover:-translate-y-1 transition-transform">
          <div class="mx-auto h-16 w-16 rounded-2xl bg-teal/10 flex items-center justify-center text-teal">${ICONS.flame}</div>
          <p class="text-sm text-ink/70 mt-2 font-medium">BBQ's &amp; tuinfeesten</p>
        </div>
        <div class="text-center hover:-translate-y-1 transition-transform">
          <div class="mx-auto h-16 w-16 rounded-2xl bg-amber/10 flex items-center justify-center text-amber">${ICONS.home}</div>
          <p class="text-sm text-ink/70 mt-2 font-medium">Huiswarmings</p>
        </div>
        <div class="text-center hover:-translate-y-1 transition-transform">
          <div class="mx-auto h-16 w-16 rounded-2xl bg-coral/10 flex items-center justify-center text-coral">${ICONS.rings}</div>
          <p class="text-sm text-ink/70 mt-2 font-medium">Bruiloften</p>
        </div>
        <div class="text-center hover:-translate-y-1 transition-transform">
          <div class="mx-auto h-16 w-16 rounded-2xl bg-teal/10 flex items-center justify-center text-teal">${ICONS.briefcase}</div>
          <p class="text-sm text-ink/70 mt-2 font-medium">Bedrijfsevents</p>
        </div>
        <div class="text-center hover:-translate-y-1 transition-transform">
          <div class="mx-auto h-16 w-16 rounded-2xl bg-amber/10 flex items-center justify-center text-amber">${ICONS.confetti}</div>
          <p class="text-sm text-ink/70 mt-2 font-medium">Buurtfeesten</p>
        </div>
      </div>
    </div>
  </section>


  <section class="py-20">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
      <div class="flex justify-center lg:order-2">
        <svg viewBox="0 0 420 300" class="w-full max-w-md" style="max-width: 460px;" fill="none">
          <defs>
            <filter id="dashShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#1C2321" flood-opacity="0.12"/>
            </filter>
          </defs>
          <g filter="url(#dashShadow)">
            <rect x="20" y="16" width="380" height="268" rx="20" fill="white"/>
          </g>
          <rect x="20" y="16" width="380" height="44" rx="20" fill="#0E3F3A"/>
          <rect x="20" y="42" width="380" height="18" fill="#0E3F3A"/>
          <path d="M38 34a5 5 0 015-5h10a5 5 0 015 5v2a5 5 0 01-5 5H43a5 5 0 01-5-5v-2z" fill="#FBF6EC" opacity="0.95"/>
          <text x="65" y="41" font-family="Fraunces, serif" font-weight="700" font-size="13" fill="#FBF6EC">aanwezig.be</text>
          <circle cx="378" cy="38" r="11" fill="#F2A73B"/>
          <text x="378" y="42" font-family="Inter, sans-serif" font-weight="700" font-size="11" fill="white" text-anchor="middle">S</text>

          <text x="40" y="86" font-family="IBM Plex Mono, monospace" font-size="10" letter-spacing="1.5" fill="#E2574B" font-weight="600">AANKOMEND</text>

          <rect x="40" y="96" width="168" height="94" rx="14" fill="#E4EFEA"/>
          <circle cx="40" cy="143" r="7" fill="#FBF6EC"/><circle cx="208" cy="143" r="7" fill="#FBF6EC"/>
          <text x="56" y="120" font-family="Fraunces, serif" font-weight="600" font-size="14" fill="#1C2321">Housewarming</text>
          <text x="56" y="136" font-family="Inter, sans-serif" font-size="10" fill="#1C2321" fill-opacity="0.45">12 sep &middot; Gent</text>
          <line x1="56" y1="150" x2="192" y2="150" stroke="#1C2321" stroke-opacity="0.08"/>
          <circle cx="61" cy="166" r="4" fill="#0E3F3A"/><rect x="70" y="163" width="30" height="6" rx="3" fill="#0E3F3A" opacity="0.55"/>
          <circle cx="108" cy="166" r="4" fill="#E2574B"/><rect x="117" y="163" width="18" height="6" rx="3" fill="#E2574B" opacity="0.55"/>
          <circle cx="143" cy="166" r="4" fill="#F2A73B"/><rect x="152" y="163" width="22" height="6" rx="3" fill="#F2A73B" opacity="0.55"/>

          <rect x="220" y="96" width="160" height="94" rx="14" fill="#E4EFEA"/>
          <circle cx="220" cy="143" r="7" fill="#FBF6EC"/><circle cx="380" cy="143" r="7" fill="#FBF6EC"/>
          <text x="236" y="120" font-family="Fraunces, serif" font-weight="600" font-size="14" fill="#1C2321">Teamevent</text>
          <text x="236" y="136" font-family="Inter, sans-serif" font-size="10" fill="#1C2321" fill-opacity="0.45">28 sep &middot; Antwerpen</text>
          <line x1="236" y1="150" x2="364" y2="150" stroke="#1C2321" stroke-opacity="0.08"/>
          <circle cx="241" cy="166" r="4" fill="#0E3F3A"/><rect x="250" y="163" width="24" height="6" rx="3" fill="#0E3F3A" opacity="0.55"/>
          <circle cx="280" cy="166" r="4" fill="#F2A73B"/><rect x="289" y="163" width="22" height="6" rx="3" fill="#F2A73B" opacity="0.55"/>
          <circle cx="317" cy="166" r="4" fill="#E2574B"/><rect x="326" y="163" width="14" height="6" rx="3" fill="#E2574B" opacity="0.55"/>

          <text x="40" y="216" font-family="IBM Plex Mono, monospace" font-size="10" letter-spacing="1.5" fill="#1C2321" fill-opacity="0.3" font-weight="600">AFGELOPEN</text>
          <rect x="40" y="226" width="340" height="46" rx="14" fill="#FBF6EC" stroke="#1C2321" stroke-opacity="0.08" stroke-width="1.5"/>
          <text x="56" y="248" font-family="Fraunces, serif" font-weight="600" font-size="13" fill="#1C2321" fill-opacity="0.55">Verjaardag Milo</text>
          <text x="56" y="262" font-family="Inter, sans-serif" font-size="9" fill="#1C2321" fill-opacity="0.3">3 aug &middot; Mechelen</text>
          <rect x="318" y="240" width="46" height="18" rx="9" fill="none" stroke="#1C2321" stroke-opacity="0.15" stroke-width="1.2"/>
          <text x="341" y="252" font-family="IBM Plex Mono, monospace" font-size="8" fill="#1C2321" fill-opacity="0.35" text-anchor="middle">KLAAR</text>
        </svg>
      </div>
      <div class="lg:order-1">
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-3">Jouw overzicht</p>
        <h2 class="heading text-3xl sm:text-4xl font-semibold text-ink">Alles op 1 dashboard, altijd actueel.</h2>
        <p class="mt-3 text-ink/60 leading-relaxed">Al je evenementen netjes gegroepeerd: wat nog moet komen bovenaan, wat achter de rug is eronder. Per evenement zie je in 1 oogopslag hoeveel mensen komen, wie nog niet reageerde, en wie afzegde — zonder een berichtje te moeten opzoeken.</p>
      </div>
    </div>
  </section>


  <section class="bg-mist py-20">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">
      <div class="max-w-lg">
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-3">In drie stappen</p>
        <h2 class="heading text-3xl sm:text-4xl font-semibold text-ink">Hoe het werkt</h2>
      </div>
      <div class="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-x-5 gap-y-10">
        <div>
          <div class="h-16 w-16 rounded-2xl bg-coral/10 text-coral flex items-center justify-center">${ICONS.pencil}</div>
          <span class="font-mono-tix text-xs text-ink/30 block mt-4">01</span>
          <h3 class="heading text-lg text-ink mt-1">Maak een account</h3>
          <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Binnen een paar minuten aangemaakt en klaar om te starten.</p>
        </div>
        <div>
          <div class="h-16 w-16 rounded-2xl bg-teal/10 text-teal flex items-center justify-center">${ICONS.calendar}</div>
          <span class="font-mono-tix text-xs text-ink/30 block mt-4">02</span>
          <h3 class="heading text-lg text-ink mt-1">Creëer je evenement</h3>
          <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Voeg een beschrijving, datum &amp; plaats toe op het dashboard.</p>
        </div>
        <div>
          <div class="h-16 w-16 rounded-2xl bg-amber/10 text-amber flex items-center justify-center">${ICONS.share}</div>
          <span class="font-mono-tix text-xs text-ink/30 block mt-4">03</span>
          <h3 class="heading text-lg text-ink mt-1">Delen maar!</h3>
          <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Stuur de link naar iedereen die je uitgenodigd hebt.</p>
        </div>
      </div>
    </div>
  </section>


  <section class="py-20">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8">
      <div class="max-w-lg">
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-3">Veelgestelde vragen</p>
        <h2 class="heading text-3xl sm:text-4xl font-semibold text-ink">Nog vragen?</h2>
      </div>
      <div class="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8 max-w-4xl">
        <div class="flex gap-4">
          <div class="h-10 w-10 rounded-xl bg-coral/10 text-coral flex items-center justify-center shrink-0">${ICONS.confetti}</div>
          <div>
            <h3 class="heading text-lg text-ink">Is aanwezig.be gratis?</h3>
            <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Ja, volledig. Je kan gratis een account maken en onbeperkt evenementen aanmaken.</p>
          </div>
        </div>
        <div class="flex gap-4">
          <div class="h-10 w-10 rounded-xl bg-teal/10 text-teal flex items-center justify-center shrink-0">${ICONS.people}</div>
          <div>
            <h3 class="heading text-lg text-ink">Heeft mijn gast een account nodig?</h3>
            <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Nee. Wie de link krijgt, kan meteen zijn aanwezigheid doorgeven — zonder te registreren.</p>
          </div>
        </div>
        <div class="flex gap-4">
          <div class="h-10 w-10 rounded-xl bg-amber/10 text-amber flex items-center justify-center shrink-0">${ICONS.pencil}</div>
          <div>
            <h3 class="heading text-lg text-ink">Kan ik mijn antwoord nog wijzigen?</h3>
            <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Ja, via de persoonlijke link die je na het invullen krijgt kan je je antwoord op elk moment aanpassen.</p>
          </div>
        </div>
        <div class="flex gap-4">
          <div class="h-10 w-10 rounded-xl bg-coral/10 text-coral flex items-center justify-center shrink-0">${ICONS.cake}</div>
          <div>
            <h3 class="heading text-lg text-ink">Voor welke evenementen kan ik dit gebruiken?</h3>
            <p class="text-sm text-ink/60 mt-1.5 leading-relaxed">Voor eender welk moment waarbij je wil weten wie er komt: verjaardagen, BBQ's, huiswarmings, bruiloften, teamevents, buurtfeesten, en meer.</p>
          </div>
        </div>
      </div>
    </div>
  </section>


  <section class="bg-teal">
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-14 flex flex-col sm:flex-row items-center justify-between gap-6">
      <div>
        <h3 class="heading text-2xl sm:text-3xl font-semibold text-white">Aanwezigheden beheren was nooit zo makkelijk.</h3>
        <p class="text-white/60 mt-1.5">Klaar om te verzamelen wie er komt?</p>
      </div>
      <a href="/register" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-7 py-3.5 rounded-full whitespace-nowrap">Maak een account</a>
    </div>
  </section>`;
  app().innerHTML = shell(html);
  injectFaqSchema();

  const demoBtn = document.getElementById("tryDemoBtn");
  if (demoBtn) demoBtn.addEventListener("click", async () => {
    demoBtn.disabled = true; demoBtn.textContent = "Bezig…";
    try {
      await db.signInAnonymously();
      navigate("/dashboard/nieuw");
      toast("Je probeert nu een gast-demo uit — maak later gerust een echt account aan.");
    } catch (err) {
      toast(err.message || "Kon geen demo starten. Is 'Anonymous sign-ins' aangezet in Supabase?", "error");
      demoBtn.disabled = false; demoBtn.textContent = "Probeer eerst gratis een demo-evenement — geen account nodig";
    }
  });
}

/* =========================================================
   REGISTER
   ========================================================= */
function authSideVisual() {
  return `
  <div class="hidden lg:block w-full max-w-sm shrink-0">
    <div class="rounded-3xl shadow-xl overflow-hidden bg-white">
      <div class="relative h-52">
        <img
          src="https://images.unsplash.com/photo-1758272133483-281d50324455?auto=format&fit=crop&w=600&h=420&q=70"
          srcset="https://images.unsplash.com/photo-1758272133483-281d50324455?auto=format&fit=crop&w=600&h=420&q=70 1x, https://images.unsplash.com/photo-1758272133483-281d50324455?auto=format&fit=crop&w=1200&h=840&q=70 2x"
          alt="Vrienden die samen proosten op een feestje"
          class="absolute inset-0 w-full h-full object-cover"
          loading="lazy" decoding="async" width="600" height="420"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/0 to-transparent"></div>
        <span class="absolute bottom-4 left-5 wax-seal h-10 w-10 rounded-full flex items-center justify-center text-white shadow-md">
          <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd"/></svg>
        </span>
      </div>
      <div class="p-7">
        <p class="heading text-2xl text-ink leading-snug">Eén link versturen.<br/>De rest volgt vanzelf.</p>
        <p class="text-sm text-ink/50 mt-2">Je gasten laten zelf weten of ze komen — jij ziet alles live binnenkomen.</p>
        <div class="mt-6 space-y-3 border-t border-ink/10 pt-5">
          <div class="flex items-center gap-2.5 text-sm text-ink/70">
            <span class="w-4 h-4 text-teal shrink-0">${ICONS.check}</span> Geen account nodig voor je gasten
          </div>
          <div class="flex items-center gap-2.5 text-sm text-ink/70">
            <span class="w-4 h-4 text-teal shrink-0">${ICONS.check}</span> Antwoord achteraf nog aan te passen
          </div>
          <div class="flex items-center gap-2.5 text-sm text-ink/70">
            <span class="w-4 h-4 text-teal shrink-0">${ICONS.check}</span> Volledig gratis, geen limiet
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

export function pageRegister(errorMsg) {
  const html = `
  <div class="min-h-[calc(100vh-72px)] flex items-center bg-cream">
  <div class="mx-auto max-w-screen-xl w-full px-4 sm:px-6 lg:px-8 py-12 flex items-center justify-center lg:justify-between gap-14">
    ${authSideVisual()}
    <div class="w-full max-w-md mx-auto lg:mx-0 bg-white rounded-3xl shadow-xl px-6 sm:px-10 py-8">
      <h1 class="heading text-2xl font-bold text-ink text-center">Registreren</h1>
      <p class="text-center text-ink/50 mt-1">Fijn dat je voor aanwezig.be kiest!</p>
      ${errorMsg ? `<p class="mt-4 text-sm text-coral text-center font-medium">${esc(errorMsg)}</p>` : ""}
      <form id="registerForm" class="mt-6 space-y-4">
        <div>
          <label class="text-sm font-semibold text-ink/70">Naam</label>
          <input id="regName" type="text" placeholder="Naam" required class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Email</label>
          <input id="regEmail" type="email" placeholder="Email" required class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Wachtwoord</label>
          <input id="regPassword" type="password" placeholder="••••••••••" required minlength="8" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          <p class="text-xs text-ink/40 mt-1">Minstens 8 tekens, niet te voorspelbaar.</p>
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Bevestig wachtwoord</label>
          <input id="regPassword2" type="password" placeholder="••••••••••" required minlength="8" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <label class="flex items-start gap-2 text-sm text-ink/60">
          <input id="regAgree" type="checkbox" required class="mt-1 shrink-0" />
          <span>Ik ga akkoord met de <a href="/voorwaarden" class="text-coral">gebruiksvoorwaarden</a> &amp; <a href="/privacy" class="text-coral">privacybeleid</a></span>
        </label>
        <button id="registerSubmit" type="submit" class="btn w-full bg-coral hover:bg-hovercoral text-white font-semibold py-3.5 rounded-full">Registreren</button>
      </form>
      <div class="flex items-center gap-3 my-5"><span class="flex-1 border-t border-ink/10"></span><span class="text-xs text-ink/40 uppercase tracking-wide">of</span><span class="flex-1 border-t border-ink/10"></span></div>
      <button id="googleAuthBtn" class="w-full flex items-center justify-center gap-2 border-2 border-ink/10 hover:bg-ink/5 rounded-full py-3 font-semibold text-ink text-sm">
        ${GOOGLE_ICON} Verder met Google
      </button>
      <p class="text-center text-sm text-ink/50 mt-5">Al een account? <a href="/login" class="text-coral font-medium">Inloggen</a></p>
    </div>
  </div>
  </div>`;
  app().innerHTML = shell(html, { hideFooter: true });
  attachGoogleButton();

  document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value;
    const password2 = document.getElementById("regPassword2").value;
    if (!name || !email || !password) { pageRegister("Vul alle velden in."); return; }
    if (password !== password2) { pageRegister("De twee wachtwoorden komen niet overeen."); return; }
    const issue = passwordIssue(password);
    if (issue) { pageRegister(issue); return; }

    const btn = document.getElementById("registerSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.signUp(name, email, password);
      toast("Account aangemaakt! Bevestig je e-mail als daarom gevraagd wordt, en log dan in.");
      navigate("/login");
    } catch (err) {
      pageRegister(err.message || "Registreren is niet gelukt.");
    }
  });
}

/* =========================================================
   LOGIN
   ========================================================= */
export function pageLogin(errorMsg) {
  const html = `
  <div class="min-h-[calc(100vh-72px)] flex items-center bg-cream">
  <div class="mx-auto max-w-screen-xl w-full px-4 sm:px-6 lg:px-8 py-12 flex items-center justify-center lg:justify-between gap-14">
    ${authSideVisual()}
    <div class="w-full max-w-md mx-auto lg:mx-0 bg-white rounded-3xl shadow-xl px-6 sm:px-10 py-8">
      <h1 class="heading text-2xl font-bold text-ink text-center">Log in</h1>
      <p class="text-center text-ink/50 mt-1">Fijn om je terug te zien!</p>
      ${errorMsg ? `<p class="mt-4 text-sm text-red text-center font-medium">${esc(errorMsg)}</p>` : ""}
      <form id="loginForm" class="mt-6 space-y-4">
        <div>
          <label class="text-sm font-semibold text-ink/70">Email</label>
          <input id="logEmail" type="email" placeholder="Email" required class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Wachtwoord</label>
          <input id="logPassword" type="password" placeholder="••••••••••" required class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          <button type="button" id="forgotPasswordBtn" class="text-xs font-semibold text-ink/40 hover:text-teal mt-1.5">Wachtwoord vergeten?</button>
          <div id="forgotPasswordWrap" class="hidden mt-3 bg-ink/5 rounded-lg p-3">
            <label class="text-xs font-semibold text-ink/60">Vul je e-mailadres in, dan sturen we een link om je wachtwoord opnieuw in te stellen</label>
            <div class="mt-2 flex gap-2">
              <input id="forgotEmail" type="email" placeholder="Email" class="flex-1 min-w-0 rounded-lg border border-ink/10 px-3 py-2 text-sm" />
              <button type="button" id="forgotSubmit" class="text-sm font-semibold text-white bg-teal hover:bg-hoverteal px-4 py-2 rounded-full shrink-0">Versturen</button>
            </div>
          </div>
        </div>
        <button id="loginSubmit" type="submit" class="btn w-full bg-coral hover:bg-hovercoral text-white font-semibold py-3.5 rounded-full">Log in</button>
      </form>
      <div class="flex items-center gap-3 my-5"><span class="flex-1 border-t border-ink/10"></span><span class="text-xs text-ink/40 uppercase tracking-wide">of</span><span class="flex-1 border-t border-ink/10"></span></div>
      <button id="googleAuthBtn" class="w-full flex items-center justify-center gap-2 border-2 border-ink/10 hover:bg-ink/5 rounded-full py-3 font-semibold text-ink text-sm">
        ${GOOGLE_ICON} Verder met Google
      </button>
      <p class="text-center text-sm text-ink/50 mt-5">Nog geen account? <a href="/register" class="text-red font-medium">Registreer</a></p>
    </div>
  </div>
  </div>`;
  app().innerHTML = shell(html, { hideFooter: true });
  attachGoogleButton();

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("logEmail").value.trim().toLowerCase();
    const password = document.getElementById("logPassword").value;

    const btn = document.getElementById("loginSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.signIn(email, password);
      navigate("/dashboard");
    } catch (err) {
      pageLogin(err.message === "Invalid login credentials"
        ? "E-mailadres of wachtwoord is onjuist."
        : (err.message || "Inloggen is niet gelukt."));
    }
  });
  document.getElementById("forgotPasswordBtn").addEventListener("click", () => {
    document.getElementById("forgotPasswordWrap").classList.toggle("hidden");
  });
  document.getElementById("forgotSubmit").addEventListener("click", async () => {
    const email = document.getElementById("forgotEmail").value.trim().toLowerCase();
    if (!email || !email.includes("@")) { toast("Vul een geldig e-mailadres in.", "error"); return; }
    const btn = document.getElementById("forgotSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.requestPasswordReset(email);
      toast("Check je mailbox — we stuurden een link om je wachtwoord opnieuw in te stellen.");
      document.getElementById("forgotPasswordWrap").classList.add("hidden");
    } catch (err) {
      toast(err.message || "Versturen is niet gelukt.", "error");
    } finally {
      btn.disabled = false; btn.textContent = "Versturen";
    }
  });
}

export function pageResetPassword() {
  const html = `
  <div class="min-h-[calc(100vh-72px)] flex items-center justify-center bg-cream px-4 py-12">
    <div class="w-full max-w-md bg-white rounded-3xl shadow-xl px-6 sm:px-10 py-8">
      <h1 class="heading text-2xl font-bold text-ink text-center">Nieuw wachtwoord instellen</h1>
      <p class="text-center text-ink/50 mt-1">Kies een nieuw wachtwoord voor je account.</p>
      <form id="resetForm" class="mt-6 space-y-4">
        <div>
          <label class="text-sm font-semibold text-ink/70">Nieuw wachtwoord</label>
          <input id="resetPw1" type="password" placeholder="••••••••••" required minlength="8" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Bevestig nieuw wachtwoord</label>
          <input id="resetPw2" type="password" placeholder="••••••••••" required minlength="8" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <button id="resetSubmit" type="submit" class="btn w-full bg-coral hover:bg-hovercoral text-white font-semibold py-3.5 rounded-full">Wachtwoord instellen</button>
      </form>
    </div>
  </div>`;
  app().innerHTML = shell(html, { hideFooter: true });

  document.getElementById("resetForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw1 = document.getElementById("resetPw1").value;
    const pw2 = document.getElementById("resetPw2").value;
    if (pw1 !== pw2) { toast("De twee wachtwoorden komen niet overeen.", "error"); return; }
    const issue = passwordIssue(pw1);
    if (issue) { toast(issue, "error"); return; }

    const btn = document.getElementById("resetSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.updatePassword(pw1);
      toast("Wachtwoord ingesteld! Je bent nu ingelogd.");
      navigate("/dashboard");
    } catch (err) {
      toast(err.message || "Instellen is niet gelukt. Vraag eventueel een nieuwe link aan.", "error");
      btn.disabled = false; btn.textContent = "Wachtwoord instellen";
    }
  });
}
function eventCard(ev, counts) {
  const c = counts[ev.id] || { aanwezig: 0, kanniet: 0, afwachting: 0, aanwezigPersonen: 0 };
  const now = new Date();
  const isPast = ev.event_datetime && new Date(ev.event_datetime) < now;
  return `
  <div class="ticket p-5 hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer" style="--ticket-bg:#E4EFEA; --notch-top:62%;" data-event-open="${ev.id}">
    <div class="flex items-start justify-between gap-2">
      <h3 class="heading text-lg text-ink">${esc(ev.title)}</h3>
      ${isPast ? `<span class="font-mono-tix text-[10px] uppercase tracking-wide text-ink/30 border border-ink/15 rounded-full px-2 py-0.5 whitespace-nowrap mt-0.5">Afgelopen</span>` : ""}
    </div>
    <div class="mt-2 space-y-1">
      <p class="text-xs text-ink/50 flex items-center gap-1.5">
        <span class="w-3.5 h-3.5 inline-block shrink-0 text-ink/30">${ICONS.calendar}</span>
        <span class="font-mono-tix">${ev.event_datetime ? `${fmtDate(ev.event_datetime)} &middot; ${fmtTime(ev.event_datetime)}` : "Nog geen datum"}</span>
      </p>
      <p class="text-xs text-ink/50 flex items-center gap-1.5">
        <span class="w-3.5 h-3.5 inline-block shrink-0 text-ink/30">${ICONS.home}</span>
        ${ev.place ? esc(ev.place) : "Nog geen locatie"}
      </p>
    </div>
    ${ev.isOwner === false ? `<span class="inline-block mt-2 text-[11px] font-semibold bg-teal/10 text-teal px-2 py-0.5 rounded-full">Mede-organisator</span>` : ""}
    <div class="mt-4 ticket-stub-divider pt-4 flex items-center gap-4 text-xs">
      <span class="flex items-center gap-1.5 text-teal font-semibold">● ${c.aanwezig}${c.aanwezigPersonen > c.aanwezig ? ` (${c.aanwezigPersonen}p)` : ""} aanwezig</span>
      <span class="flex items-center gap-1.5 text-coral font-semibold">● ${c.kanniet} kan niet</span>
      <span class="flex items-center gap-1.5 text-amber font-semibold">● ${c.afwachting} in afwachting</span>
    </div>
  </div>`;
}

export async function pageDashboard() {
  if (!isLoggedIn()) { navigate("/login"); return; }

  app().innerHTML = shell(`
    <div class="bg-mist">
      <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
        <div class="bg-teal rounded-2xl p-6 sm:p-8">
          <p class="font-mono-tix text-xs tracking-widest uppercase text-white/50">Dashboard</p>
          <h1 class="heading text-2xl sm:text-3xl text-white mt-1">Welkom terug, ${esc(state.profile?.name || "")}</h1>
          <p class="text-white/60 mt-1.5">Hier heb je een overzicht van al je evenementen.</p>
        </div>
        <div id="dashboardStatsWrap" class="mt-5 grid grid-cols-3 gap-4"></div>
        <div class="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h2 class="heading text-lg text-ink">Jouw evenementen</h2>
          <div class="flex items-center gap-3 w-full sm:w-auto">
            <input id="eventSearch" type="text" placeholder="Zoeken" class="w-full sm:w-64 rounded-full border border-ink/10 px-4 py-2.5 text-sm bg-white" />
            <a href="/dashboard/nieuw" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-4 py-2.5 rounded-full whitespace-nowrap inline-flex items-center gap-1">Nieuw +</a>
          </div>
        </div>
        <div id="eventListWrap" class="mt-6 pb-10">
          <div class="animate-pulse text-ink/40 text-center py-16">Evenementen laden…</div>
        </div>
      </div>
    </div>`);

  let allEvents = [];
  let counts = {};
  try {
    allEvents = await db.listEventsForOwner(state.user.id);
    counts = await db.countsForEvents(allEvents.map((e) => e.id));
  } catch (err) {
    document.getElementById("eventListWrap").innerHTML =
      `<p class="text-coral text-center py-10">Kon evenementen niet laden: ${esc(err.message)}</p>`;
    return;
  }

  const totalAanwezig = Object.values(counts).reduce((sum, c) => sum + (c.aanwezigPersonen ?? c.aanwezig), 0);
  const totalReacties = Object.values(counts).reduce((sum, c) => sum + c.aanwezig + c.kanniet + c.afwachting, 0);
  const upcoming = allEvents.filter((e) => e.event_datetime && new Date(e.event_datetime) > new Date()).length;
  document.getElementById("dashboardStatsWrap").innerHTML = `
    <div class="ticket p-4 text-center" style="--ticket-bg:#E4EFEA;">
      <p class="heading text-2xl text-teal">${allEvents.length}</p>
      <p class="text-xs text-ink/40 mt-0.5">${allEvents.length === 1 ? "Evenement" : "Evenementen"}</p>
    </div>
    <div class="ticket p-4 text-center" style="--ticket-bg:#E4EFEA;">
      <p class="heading text-2xl text-coral">${totalAanwezig}</p>
      <p class="text-xs text-ink/40 mt-0.5">Mensen komen totaal</p>
    </div>
    <div class="ticket p-4 text-center" style="--ticket-bg:#E4EFEA;">
      <p class="heading text-2xl text-amber">${upcoming}</p>
      <p class="text-xs text-ink/40 mt-0.5">Nog te gaan</p>
    </div>`;

  function renderList(query) {
    const q = (query || "").trim().toLowerCase();
    const filtered = q ? allEvents.filter((e) => e.title.toLowerCase().includes(q)) : allEvents;
    const container = document.getElementById("eventListWrap");
    if (filtered.length === 0) {
      container.innerHTML = `
      <div class="ticket py-14 text-center px-6" style="--ticket-bg:#E4EFEA;">
        <svg viewBox="0 0 120 90" class="mx-auto w-24 h-auto mb-4" fill="none">
          <rect x="14" y="10" width="70" height="52" rx="10" fill="white" stroke="#1C2321" stroke-opacity="0.12" stroke-width="2" stroke-dasharray="5 5"/>
          <rect x="26" y="24" width="34" height="6" rx="3" fill="#1C2321" fill-opacity="0.12"/>
          <rect x="26" y="36" width="22" height="5" rx="2.5" fill="#1C2321" fill-opacity="0.1"/>
          <circle cx="88" cy="50" r="16" fill="#E2574B"/>
          <path d="M88 43v14M81 50h14" stroke="white" stroke-width="2.6" stroke-linecap="round"/>
        </svg>
        <p class="text-ink/60">${q ? "Geen evenementen gevonden voor die zoekopdracht." : "Nog geen evenementen — maak je eerste aan en verzamel wie er komt."}</p>
        <a href="/dashboard/nieuw" class="mt-5 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Nieuw evenement aanmaken</a>
      </div>`;
    } else {
      const now = new Date();
      // Evenementen zonder datum tellen als "aankomend" — je weet nog niet
      // wanneer het is, dus het hoort niet zomaar bij het gepasseerde weg te vallen.
      const isPast = (e) => e.event_datetime && new Date(e.event_datetime) < now;
      const upcomingList = filtered.filter((e) => !isPast(e))
        .sort((a, b) => {
          if (!a.event_datetime) return 1;
          if (!b.event_datetime) return -1;
          return new Date(a.event_datetime) - new Date(b.event_datetime);
        });
      const pastList = filtered.filter(isPast)
        .sort((a, b) => new Date(b.event_datetime) - new Date(a.event_datetime));

      const section = (title, list, opts) => {
        if (list.length === 0) return "";
        opts = opts || {};
        return `
        <div class="${opts.mt || "mt-8"}">
          <h3 class="font-mono-tix text-xs uppercase tracking-widest text-ink/40 mb-3">${title} (${list.length})</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-5${opts.faded ? " opacity-70" : ""}">
            ${list.map((e) => eventCard(e, counts)).join("")}
          </div>
        </div>`;
      };

      container.innerHTML =
        section("Aankomend", upcomingList, { mt: "mt-0" }) +
        section("Afgelopen", pastList, { faded: true });

      container.querySelectorAll("[data-event-open]").forEach((el) => {
        el.addEventListener("click", () => navigate("/dashboard/event/" + el.getAttribute("data-event-open")));
      });
    }
  }
  renderList("");
  document.getElementById("eventSearch").addEventListener("input", (e) => renderList(e.target.value));
}

/* =========================================================
   NIEUW / BEWERK EVENT
   ========================================================= */
export async function pageEventForm(editId) {
  if (!isLoggedIn()) { navigate("/login"); return; }

  let editing = null;
  if (editId) {
    try { editing = await db.getEventById(editId, state.user.id); }
    catch (err) { toast(err.message, "error"); }
    if (!editing) { navigate("/dashboard"); return; }
  }

  const title = editing ? "Evenement bewerken" : "Nieuw evenement toevoegen";
  const sub = editing ? "Pas hier de gegevens van je evenement aan:" : "Vul hier de gegevens van je evenement in:";
  const dateVal = editing && editing.event_datetime ? editing.event_datetime.slice(0, 10) : "";
  const timeVal = editing && editing.event_datetime ? editing.event_datetime.slice(11, 16) : "";

  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <p class="text-sm text-ink/40 mb-4"><a href="/dashboard" class="hover:text-teal">Overzicht</a> &rsaquo; ${editing ? "Bewerken" : "Toevoegen"}</p>
      <div class="bg-teal rounded-2xl p-6 sm:p-8">
        <h1 class="heading text-2xl font-bold text-white">${title}</h1>
        <p class="text-white/90 mt-1">${sub}</p>
      </div>
      <form id="eventForm" class="mt-8 max-w-xl space-y-6">
        <div>
          <label class="block font-semibold text-gray-800">Titel <span class="text-red">*</span></label>
          <p class="text-sm text-ink/40 mb-1">Geef je evenement een naam</p>
          <input id="evTitle" required type="text" value="${editing ? esc(editing.title) : ""}" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="block font-semibold text-gray-800">Plaats</label>
          <p class="text-sm text-ink/40 mb-1">Waar moeten de uitgenodigden zijn?</p>
          <input id="evPlace" type="text" value="${editing ? esc(editing.place || "") : ""}" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="block font-semibold text-gray-800">Datum</label>
          <p class="text-sm text-ink/40 mb-1">Op welke dag moeten ze aanwezig zijn?</p>
          <input id="evDate" type="date" value="${dateVal}" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="block font-semibold text-gray-800">Tijd</label>
          <p class="text-sm text-ink/40 mb-1">Hoelaat moeten ze aanwezig zijn?</p>
          <input id="evTime" type="time" value="${timeVal}" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
        </div>
        <div>
          <label class="block font-semibold text-gray-800">Beschrijving</label>
          <textarea id="evDesc" rows="4" placeholder="Voeg hier een beschrijving toe voor je evenement" class="w-full rounded-lg border border-ink/10 px-3 py-2.5">${editing ? esc(editing.description || "") : ""}</textarea>
        </div>
        <div class="flex items-center gap-3">
          <button id="evSubmit" type="submit" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">${editing ? "Wijzigingen opslaan" : "Evenement Aanmaken"}</button>
          ${editing ? `<button id="deleteEventBtn" type="button" class="text-coral bg-coral/10 hover:bg-coral/20 font-semibold px-5 py-3 rounded-full">Evenement verwijderen</button>` : ""}
        </div>
      </form>
    </div>`);

  const deleteBtn = document.getElementById("deleteEventBtn");
  if (deleteBtn) deleteBtn.addEventListener("click", async () => {
    if (!(await showConfirm({
      title: "Evenement verwijderen?",
      message: `"${editing.title}" en alle aanwezigheden hierbij worden definitief verwijderd. Dit kan niet ongedaan gemaakt worden.`,
      confirmText: "Ja, verwijderen",
      danger: true,
    }))) return;
    deleteBtn.disabled = true; deleteBtn.textContent = "Bezig…";
    try {
      await db.deleteEvent(editing.id, state.user.id);
      navigate("/dashboard");
      toast("Evenement verwijderd.");
    } catch (err) {
      toast(err.message || "Verwijderen is niet gelukt.", "error");
      deleteBtn.disabled = false; deleteBtn.textContent = "Evenement verwijderen";
    }
  });

  document.getElementById("eventForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const dateVal2 = document.getElementById("evDate").value;
    const timeVal2 = document.getElementById("evTime").value;
    // Datum verplicht zodra er een tijd is opgegeven (en omgekeerd), anders
    // krijg je een halve datum die nergens correct weer te geven is.
    let datetime = null;
    if (dateVal2 && timeVal2) datetime = `${dateVal2}T${timeVal2}`;
    else if (dateVal2 && !timeVal2) datetime = `${dateVal2}T00:00`;

    const payload = {
      title: document.getElementById("evTitle").value.trim(),
      place: document.getElementById("evPlace").value.trim(),
      datetime,
      description: document.getElementById("evDesc").value.trim(),
    };
    if (!payload.title) { toast("Geef je evenement een titel.", "error"); return; }
    if (timeVal2 && !dateVal2) { toast("Vul ook een datum in.", "error"); return; }

    const btn = document.getElementById("evSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      if (editing) {
        await db.updateEvent(editing.id, payload);
        navigate("/dashboard/event/" + editing.id);
        toast("Evenement bijgewerkt.");
      } else {
        const created = await db.createEvent(state.user.id, payload);
        navigate("/dashboard/event/" + created.id);
        toast("Evenement aangemaakt!");
      }
    } catch (err) {
      toast(err.message || "Opslaan is niet gelukt.", "error");
      btn.disabled = false; btn.textContent = editing ? "Wijzigingen opslaan" : "Evenement Aanmaken";
    }
  });
}

/* =========================================================
   EVENT DETAIL
   ========================================================= */
function metaRow(icon, label) {
  return `<div class="flex items-center gap-3 py-2.5">
    <span class="h-9 w-9 rounded-lg bg-coral/10 text-coral flex items-center justify-center">${icon}</span>
    <span class="${label === "Niet aangeduid" ? "text-coral/60 italic" : "text-ink/70"} text-sm">${esc(label)}</span>
  </div>`;
}

export async function pageEventDetail(id) {
  if (!isLoggedIn()) { navigate("/login"); return; }

  app().innerHTML = shell(`<div class="py-24 text-center text-ink/40">Evenement laden…</div>`);

  let ev;
  try { ev = await db.getEventById(id, state.user.id); }
  catch (err) { toast(err.message, "error"); navigate("/dashboard"); return; }
  if (!ev) { navigate("/dashboard"); return; }

  let counts = { aanwezig: 0, kanniet: 0, afwachting: 0, aanwezigPersonen: 0 };
  try { counts = (await db.countsForEvents([ev.id]))[ev.id]; } catch (err) { /* toon 0's bij fout */ }

  let collaborators = [];
  if (ev.isOwner) {
    try { collaborators = await db.listCollaborators(ev.id); } catch (err) { /* niet fataal */ }
  }

  const url = shareUrl(ev.code);
  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <p class="font-mono-tix text-xs text-ink/40 mb-4"><a href="/dashboard" class="hover:text-teal">Overzicht</a> &rsaquo; ${esc(ev.title)}</p>
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-1">
          <div class="bg-teal rounded-2xl p-6">
            <h1 class="heading text-2xl text-white">${esc(ev.title)}</h1>
            <p class="text-white/60 mt-2 text-sm">Beheer aanwezigheden &amp; bewerk je event waar nodig.</p>
            ${!ev.isOwner ? `<span class="inline-block mt-2 text-xs font-semibold bg-white/15 text-white px-2.5 py-1 rounded-full">Je bent mede-organisator</span>` : ""}
          </div>
          <button id="viewAttendeesBtn" class="mt-4 w-full border-2 border-ink/10 rounded-2xl py-3.5 font-semibold text-ink hover:bg-white inline-flex items-center justify-center gap-2">
            ${ICONS.people} Bekijk aanwezigheden
          </button>
          <button id="duplicateEventBtn" class="mt-3 w-full border-2 border-ink/10 rounded-2xl py-3.5 font-semibold text-ink hover:bg-white inline-flex items-center justify-center gap-2">
            ${ICONS.duplicate} Dupliceer dit evenement
          </button>
        </div>
        <div class="lg:col-span-2 space-y-5">
          <div class="grid grid-cols-3 gap-4">
            <div data-stat-filter="aanwezig" class="bg-white rounded-2xl p-4 flex items-center gap-3 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all">
              <span class="h-10 w-10 rounded-full bg-teal text-white flex items-center justify-center">${ICONS.check}</span>
              <div>
                <p class="text-xl heading text-ink">${counts.aanwezig}${counts.aanwezigPersonen > counts.aanwezig ? ` <span class="text-sm text-ink/40 font-normal">(${counts.aanwezigPersonen} pers.)</span>` : ""}</p>
                <p class="text-xs text-ink/40">Aanwezig</p>
              </div>
            </div>
            <div data-stat-filter="kan_niet" class="bg-white rounded-2xl p-4 flex items-center gap-3 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all">
              <span class="h-10 w-10 rounded-full bg-coral text-white flex items-center justify-center">${ICONS.cross}</span>
              <div><p class="text-xl heading text-ink">${counts.kanniet}</p><p class="text-xs text-ink/40">Kan niet</p></div>
            </div>
            <div data-stat-filter="in_afwachting" class="bg-white rounded-2xl p-4 flex items-center gap-3 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all">
              <span class="h-10 w-10 rounded-full bg-amber text-white flex items-center justify-center">?</span>
              <div><p class="text-xl heading text-ink">${counts.afwachting}</p><p class="text-xs text-ink/40">In afwachting</p></div>
            </div>
          </div>
          <p class="text-xs text-ink/30 -mt-2">Klik op een vakje voor de lijst van die categorie</p>
          <div class="ticket p-6" style="--ticket-bg:#FBF6EC; --notch-top:26%;">
            <div class="flex items-center gap-3 flex-wrap">
              <span class="h-9 w-9 rounded-lg bg-coral/10 text-coral flex items-center justify-center">${ICONS.share}</span>
              <a href="/uitnodiging/${ev.code}" class="font-mono-tix text-sm text-teal font-medium underline break-all">${esc(ev.slug)}/${ev.code}</a>
              <button id="copyLinkBtn" class="ml-auto text-sm font-semibold text-coral border border-coral/30 rounded-full px-3.5 py-1.5 hover:bg-coral/5">Kopiëren</button>
            </div>
            <div class="mt-3 ticket-stub-divider pt-1 divide-y divide-ink/5">
              <div class="flex items-center gap-3 py-2.5">
                <span class="h-9 w-9 rounded-lg bg-coral/10 text-coral flex items-center justify-center">${ICONS.home}</span>
                <span class="${ev.place ? "text-ink/70" : "text-coral/60 italic"} text-sm">${ev.place ? esc(ev.place) : "Niet aangeduid"}</span>
                ${ev.place ? `<a href="${mapsUrl(ev.place)}" target="_blank" rel="noopener" class="text-xs font-semibold text-teal underline ml-auto">Route</a>` : ""}
              </div>
              ${ev.place ? `<div class="py-3"><div class="rounded-lg overflow-hidden border border-ink/10"><iframe src="${mapsEmbedUrl(ev.place)}" width="100%" height="120" style="border:0; display:block;" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Kaart van ${esc(ev.place)}"></iframe></div></div>` : ""}
              ${metaRow(ICONS.calendar, ev.event_datetime ? fmtDate(ev.event_datetime) : "Niet aangeduid")}
              ${metaRow(ICONS.clock, ev.event_datetime ? fmtTime(ev.event_datetime) : "Niet aangeduid")}
              ${metaRow(ICONS.chat, ev.description || "Niet aangeduid")}
            </div>
            <div class="mt-3 pt-4 border-t border-ink/5 flex items-center justify-end gap-3">
              ${ev.isOwner ? `<button id="deleteEventBtn" class="text-coral bg-coral/10 hover:bg-coral/20 font-semibold px-4 py-2.5 rounded-full">Verwijderen</button>` : ""}
              <a href="/dashboard/event/${ev.id}/bewerken" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-4 py-2.5 rounded-full">Bewerken</a>
            </div>
          </div>

          ${ev.isOwner ? `
          <div class="ticket p-6" style="--ticket-bg:#FBF6EC;">
            <h2 class="heading text-lg text-ink">Mede-organisators</h2>
            <p class="text-sm text-ink/50 mt-1">Voeg iemand toe die dit evenement mee mag beheren — bv. je partner of een collega. Diegene moet al een account hebben op aanwezig.be.</p>
            <div id="collabListWrap" class="mt-4 space-y-2">
              ${collaborators.length === 0
                ? `<p class="text-sm text-ink/40 italic">Nog geen mede-organisators toegevoegd.</p>`
                : collaborators.map((c) => `
                  <div class="flex items-center justify-between bg-white rounded-lg px-3.5 py-2.5" data-collab-row="${c.id}">
                    <span class="text-sm text-ink">${esc(c.name)}</span>
                    <button data-remove-collab="${c.id}" class="text-xs font-semibold text-coral hover:underline">Verwijderen</button>
                  </div>`).join("")}
            </div>
            <form id="collabForm" class="mt-4 flex gap-2">
              <input id="collabEmail" type="email" required placeholder="E-mailadres" class="flex-1 min-w-0 rounded-lg border border-ink/10 px-3 py-2.5 text-sm" />
              <button id="collabSubmit" type="submit" class="btn bg-teal hover:bg-hoverteal text-white font-semibold px-4 py-2.5 rounded-full text-sm whitespace-nowrap shrink-0">Toevoegen</button>
            </form>
          </div>` : ""}
        </div>
      </div>
    </div>`);

  document.getElementById("viewAttendeesBtn").addEventListener("click", () => navigate("/dashboard/event/" + ev.id + "/aanwezigheden"));
  document.querySelectorAll("[data-stat-filter]").forEach((card) => {
    card.addEventListener("click", () => navigate("/dashboard/event/" + ev.id + "/aanwezigheden/" + card.getAttribute("data-stat-filter")));
  });
  document.getElementById("copyLinkBtn").addEventListener("click", (e) => {
    copyToClipboard(url);
    e.target.textContent = "Gekopieerd";
    setTimeout(() => { e.target.textContent = "Kopiëren"; }, 1500);
  });
  document.getElementById("duplicateEventBtn").addEventListener("click", async (e) => {
    e.target.disabled = true; e.target.textContent = "Bezig…";
    try {
      const copy = await db.duplicateEvent(ev.id, state.user.id);
      navigate("/dashboard/event/" + copy.id);
      toast("Kopie aangemaakt — pas gerust de datum aan.");
    } catch (err) {
      toast(err.message || "Dupliceren is niet gelukt.", "error");
      e.target.disabled = false; e.target.innerHTML = ICONS.duplicate + " Dupliceer dit evenement";
    }
  });
  const deleteBtn = document.getElementById("deleteEventBtn");
  if (deleteBtn) deleteBtn.addEventListener("click", async () => {
    if (!(await showConfirm({
      title: "Evenement verwijderen?",
      message: `"${ev.title}" en alle aanwezigheden hierbij worden definitief verwijderd.`,
      confirmText: "Ja, verwijderen",
      danger: true,
    }))) return;
    try {
      await db.deleteEvent(ev.id, state.user.id);
      navigate("/dashboard");
      toast("Evenement verwijderd.");
    } catch (err) { toast(err.message, "error"); }
  });

  const collabForm = document.getElementById("collabForm");
  if (collabForm) collabForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("collabEmail").value.trim();
    const btn = document.getElementById("collabSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.addCollaboratorByEmail(ev.id, email);
      toast("Mede-organisator toegevoegd.");
      pageEventDetail(ev.id);
    } catch (err) {
      toast(err.message || "Toevoegen is niet gelukt.", "error");
      btn.disabled = false; btn.textContent = "Toevoegen";
    }
  });
  document.querySelectorAll("[data-remove-collab]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!(await showConfirm({
        title: "Mede-organisator verwijderen?",
        message: "Deze persoon kan dit evenement dan niet meer beheren.",
        confirmText: "Ja, verwijderen",
        danger: true,
      }))) return;
      try {
        await db.removeCollaborator(btn.getAttribute("data-remove-collab"));
        pageEventDetail(ev.id);
      } catch (err) { toast(err.message, "error"); }
    });
  });
}

/* =========================================================
   AANWEZIGHEDEN
   ========================================================= */
function statusBadge(status) {
  if (status === "aanwezig") return `<span class="font-mono-tix text-[11px] font-semibold px-2.5 py-1 rounded-full border border-teal text-teal -rotate-2 inline-block">AANWEZIG</span>`;
  if (status === "kan_niet") return `<span class="font-mono-tix text-[11px] font-semibold px-2.5 py-1 rounded-full border border-coral text-coral -rotate-2 inline-block">KAN NIET</span>`;
  return `<span class="font-mono-tix text-[11px] font-semibold px-2.5 py-1 rounded-full border border-amber text-amber -rotate-2 inline-block">IN AFWACHTING</span>`;
}

export async function pageAttendees(eventId, statusFilter) {
  if (!isLoggedIn()) { navigate("/login"); return; }

  app().innerHTML = shell(`<div class="py-24 text-center text-ink/40">Laden…</div>`);

  let ev;
  try { ev = await db.getEventById(eventId, state.user.id); }
  catch (err) { toast(err.message, "error"); navigate("/dashboard"); return; }
  if (!ev) { navigate("/dashboard"); return; }

  let list = [];
  try { list = await db.listAttendees(ev.id); }
  catch (err) { toast(err.message, "error"); }

  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <p class="font-mono-tix text-xs text-ink/40 mb-4"><a href="/dashboard/event/${ev.id}" class="hover:text-teal">${esc(ev.title)}</a> &rsaquo; Aanwezigheden</p>
      <div class="bg-teal rounded-2xl p-6 sm:p-8">
        <h1 class="heading text-2xl text-white">Je aanwezigen</h1>
        <p class="text-white/60 mt-1">Hier heb je een overzicht van al je aanwezigen.</p>
      </div>
      <div class="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-2">
          <p class="text-sm text-ink/40">Gesorteerd op nieuwste eerst.</p>
          ${statusFilter ? `<span class="inline-flex items-center gap-1.5 text-xs font-semibold bg-teal/10 text-teal px-3 py-1 rounded-full">Gefilterd: ${statusLabel(statusFilter)} <button id="clearStatusFilter" class="hover:text-coral">&times;</button></span>` : ""}
        </div>
        <div class="flex items-center gap-2 w-full sm:w-auto flex-wrap">
          <input id="attendeeSearch" type="text" placeholder="Naam of opmerking" class="w-full sm:w-72 rounded-full border border-ink/10 px-4 py-2.5 text-sm bg-white" />
          <button id="exportCsvBtn" class="btn border-2 border-ink/10 hover:bg-white text-ink font-semibold px-4 py-2.5 rounded-full text-sm whitespace-nowrap inline-flex items-center gap-1.5"><span class="w-4 h-4 inline-block">${ICONS.download}</span> Exporteren</button>
          ${GOOGLE_OAUTH_CLIENT_ID ? `<button id="exportDriveBtn" class="btn border-2 border-ink/10 hover:bg-white text-ink font-semibold px-4 py-2.5 rounded-full text-sm whitespace-nowrap inline-flex items-center gap-1.5">${GOOGLE_ICON} Naar Google Drive</button>` : ""}
        </div>
      </div>
      <div id="attendeeListWrap" class="mt-6"></div>
    </div>`);

  const clearBtn = document.getElementById("clearStatusFilter");
  if (clearBtn) clearBtn.addEventListener("click", () => navigate("/dashboard/event/" + ev.id + "/aanwezigheden"));

  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    if (list.length === 0) { toast("Nog geen aanwezigen om te exporteren.", "error"); return; }
    downloadAttendeesCsv(ev.title, list);
  });

  const driveBtn = document.getElementById("exportDriveBtn");
  if (driveBtn) driveBtn.addEventListener("click", async () => {
    if (list.length === 0) { toast("Nog geen aanwezigen om te exporteren.", "error"); return; }
    driveBtn.disabled = true;
    const originalHtml = driveBtn.innerHTML;
    driveBtn.textContent = "Bezig…";
    try {
      const csv = buildAttendeesCsv(list);
      const filename = slugify(ev.title) + "-aanwezigen.csv";
      const file = await exportCsvToGoogleDrive(filename, csv);
      toast("Geëxporteerd naar je Google Drive!");
      if (file.webViewLink) window.open(file.webViewLink, "_blank", "noopener");
    } catch (err) {
      toast(err.message || "Exporteren naar Google Drive is niet gelukt.", "error");
    } finally {
      driveBtn.disabled = false;
      driveBtn.innerHTML = originalHtml;
    }
  });

  function changeHistoryLine(a) {
    const confirmedOn = a.created_at ? fmtDate(a.created_at) : null;
    if (!confirmedOn) return "";
    let line = `Bevestigd op <span class="font-mono-tix">${confirmedOn}</span>`;
    if (a.updated_at) {
      line += ` · gewijzigd op <span class="font-mono-tix">${fmtDate(a.updated_at)}</span>`;
      if (a.previous_status) line += ` (was: ${statusLabel(a.previous_status)})`;
    }
    return `<p class="text-xs text-ink/35 mt-1">${line}</p>`;
  }

  function renderRows(query) {
    const q = (query || "").trim().toLowerCase();
    let filtered = statusFilter ? list.filter((a) => a.status === statusFilter) : list;
    filtered = q ? filtered.filter((a) => a.name.toLowerCase().includes(q) || (a.opmerking || "").toLowerCase().includes(q)) : filtered;
    const container = document.getElementById("attendeeListWrap");
    if (filtered.length === 0) {
      container.innerHTML = `
      <div class="ticket py-14 text-center px-6" style="--ticket-bg:#FBF6EC;">
        <svg viewBox="0 0 120 80" class="mx-auto w-24 h-auto mb-4" fill="none">
          <circle cx="26" cy="24" r="10" fill="#E4EFEA"/>
          <rect x="42" y="19" width="50" height="6" rx="3" fill="#1C2321" fill-opacity="0.12"/>
          <circle cx="26" cy="48" r="10" fill="#FCEFD9" opacity="0.7"/>
          <rect x="42" y="43" width="38" height="6" rx="3" fill="#1C2321" fill-opacity="0.08"/>
          <path d="M20 66c14-6 66-6 80 0" stroke="#1C2321" stroke-opacity="0.15" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>
        </svg>
        <p class="text-ink/60">${q ? "Geen aanwezigen gevonden voor die zoekopdracht." : "Nog niemand heeft gereageerd — deel je link met je genodigden:"}</p>
        ${q ? "" : `<a href="/uitnodiging/${ev.code}" class="font-mono-tix text-sm text-coral font-medium underline break-all mt-2 inline-block">${esc(shareUrl(ev.code))}</a>`}
      </div>`;
    } else {
      container.innerHTML = `<div class="ticket divide-y divide-ink/5" style="--ticket-bg:#FBF6EC;">
        ${filtered.map((a) => `
        <div class="p-4" data-row="${a.id}">
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="font-medium text-ink truncate">${esc(a.name)}${a.status === "aanwezig" && a.guest_count > 1 ? ` <span class="text-sm text-ink/40 font-normal">(${a.guest_count} personen)</span>` : ""}</p>
              ${a.email ? `<p class="text-xs text-ink/40 mt-0.5 flex items-center gap-1"><span class="inline-block w-3 h-3">${ICONS.mail}</span> ${esc(a.email)}</p>` : ""}
              ${a.opmerking ? `<p class="text-sm text-ink/50 mt-0.5">${esc(a.opmerking)}</p>` : ""}
              ${changeHistoryLine(a)}
              ${a.host_note ? `<p class="text-xs text-teal mt-1 border-l-2 border-teal/40 pl-2">${esc(a.host_note)}</p>` : ""}
            </div>
            <div class="flex items-center gap-2 shrink-0">
              ${statusBadge(a.status)}
              <button data-note="${a.id}" class="text-ink/30 hover:text-teal" title="Notitie toevoegen"><span class="inline-block w-4 h-4">${ICONS.pencil}</span></button>
              <button data-remove-start="${a.id}" class="text-ink/20 hover:text-coral" title="Verwijderen"><span class="inline-block w-4 h-4">${ICONS.cross}</span></button>
            </div>
          </div>
          <div data-confirm-wrap="${a.id}" class="hidden mt-3 bg-coral/5 border border-coral/20 rounded-lg p-3 flex items-center justify-between gap-3">
            <p class="text-sm text-coral">Deze aanwezige definitief verwijderen? Dit kan niet ongedaan gemaakt worden.</p>
            <div class="flex items-center gap-2 shrink-0">
              <button data-remove-cancel="${a.id}" class="text-sm font-semibold text-ink/50 px-3 py-1.5 rounded-full hover:bg-white">Annuleren</button>
              <button data-remove-confirm="${a.id}" class="text-sm font-semibold text-white bg-coral hover:bg-hovercoral px-3.5 py-1.5 rounded-full">Ja, verwijderen</button>
            </div>
          </div>
          <div data-note-wrap="${a.id}" class="hidden mt-3 flex items-center gap-2">
            <input data-note-input="${a.id}" type="text" value="${esc(a.host_note || "")}" placeholder="Privé-notitie, enkel voor jou zichtbaar" class="flex-1 min-w-0 rounded-lg border border-ink/10 px-3 py-2 text-sm" />
            <button data-note-save="${a.id}" class="text-sm font-semibold text-white bg-teal hover:bg-hoverteal px-3.5 py-2 rounded-full shrink-0">Opslaan</button>
          </div>
        </div>`).join("")}
      </div>`;

      // Verwijderen vraagt nu een expliciete tweede bevestiging in de rij zelf
      // (geen instant-delete meer op 1 klik).
      container.querySelectorAll("[data-remove-start]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelector(`[data-confirm-wrap="${btn.getAttribute("data-remove-start")}"]`)?.classList.remove("hidden");
        });
      });
      container.querySelectorAll("[data-remove-cancel]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelector(`[data-confirm-wrap="${btn.getAttribute("data-remove-cancel")}"]`)?.classList.add("hidden");
        });
      });
      container.querySelectorAll("[data-remove-confirm]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const attId = btn.getAttribute("data-remove-confirm");
          btn.disabled = true; btn.textContent = "Bezig…";
          try {
            await db.removeAttendee(attId);
            list = list.filter((a) => a.id !== attId);
            renderRows(document.getElementById("attendeeSearch").value);
            toast("Aanwezige verwijderd.");
          } catch (err) { toast(err.message, "error"); }
        });
      });

      container.querySelectorAll("[data-note]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelector(`[data-note-wrap="${btn.getAttribute("data-note")}"]`)?.classList.toggle("hidden");
        });
      });
      container.querySelectorAll("[data-note-save]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const attId = btn.getAttribute("data-note-save");
          const input = document.querySelector(`[data-note-input="${attId}"]`);
          btn.disabled = true; btn.textContent = "Bezig…";
          try {
            await db.updateAttendeeHostNote(attId, input.value.trim());
            const row = list.find((a) => a.id === attId);
            if (row) row.host_note = input.value.trim();
            renderRows(document.getElementById("attendeeSearch").value);
            toast("Notitie opgeslagen.");
          } catch (err) {
            toast(err.message, "error");
            btn.disabled = false; btn.textContent = "Opslaan";
          }
        });
      });
    }
  }
  renderRows("");
  document.getElementById("attendeeSearch").addEventListener("input", (e) => renderRows(e.target.value));
}

/* =========================================================
   PROFIEL
   ========================================================= */
export async function pageAdmin() {
  if (!isLoggedIn()) { navigate("/login"); return; }
  if (!state.profile?.is_admin) { navigate("/dashboard"); return; }

  app().innerHTML = shell(`<div class="py-24 text-center text-ink/40">Laden…</div>`);

  let stats, feedbackList, messagesList, users;
  try {
    [stats, feedbackList, messagesList, users] = await Promise.all([
      db.getAdminStats(),
      db.listRecentFeedback(15),
      db.listRecentMessages(15),
      db.adminListUsers(),
    ]);
  } catch (err) {
    app().innerHTML = shell(`<div class="py-24 text-center text-coral">Kon admin-gegevens niet laden: ${esc(err.message)}</div>`);
    return;
  }

  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <div class="bg-ink rounded-2xl p-6 sm:p-8">
        <p class="font-mono-tix text-xs tracking-widest uppercase text-white/50">Admin &middot; enkel voor jou zichtbaar</p>
        <h1 class="heading text-2xl sm:text-3xl text-white mt-1">Inzichtdashboard</h1>
      </div>

      <div class="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="ticket p-5 text-center" style="--ticket-bg:#FBF6EC;">
          <p class="heading text-3xl text-teal">${stats.userCount}</p>
          <p class="text-xs text-ink/40 mt-1">Gebruikers</p>
        </div>
        <div class="ticket p-5 text-center" style="--ticket-bg:#FBF6EC;">
          <p class="heading text-3xl text-teal">${stats.eventCount}</p>
          <p class="text-xs text-ink/40 mt-1">Evenementen</p>
        </div>
        <div class="ticket p-5 text-center" style="--ticket-bg:#FBF6EC;">
          <p class="heading text-3xl text-coral">${stats.totalRsvps}</p>
          <p class="text-xs text-ink/40 mt-1">RSVP's totaal</p>
        </div>
        <div class="ticket p-5 text-center" style="--ticket-bg:#FBF6EC;">
          <p class="heading text-3xl text-amber">${stats.totalPeople}</p>
          <p class="text-xs text-ink/40 mt-1">Personen aanwezig</p>
        </div>
      </div>

      <div class="mt-10">
        <div class="flex items-center justify-between mb-3">
          <h2 class="heading text-lg text-ink">Gebruikers (${users.length})</h2>
          <input id="adminUserSearch" type="text" placeholder="Zoeken op naam of e-mail" class="rounded-full border border-ink/10 px-4 py-2 text-sm w-64" />
        </div>
        <div id="adminUsersWrap" class="ticket divide-y divide-ink/5" style="--ticket-bg:#FBF6EC;"></div>
      </div>

      <div class="mt-8">
        <h2 class="heading text-lg text-ink mb-3">Evenement opzoeken (titel of code)</h2>
        <div class="flex gap-2 max-w-lg">
          <input id="adminEventSearch" type="text" placeholder="bv. Housewarming of PiS7bbr..." class="flex-1 min-w-0 rounded-full border border-ink/10 px-4 py-2.5 text-sm" />
          <button id="adminSearchBtn" class="btn bg-teal hover:bg-hoverteal text-white font-semibold px-5 py-2.5 rounded-full text-sm shrink-0">Zoeken</button>
        </div>
        <div id="adminEventResults" class="mt-4"></div>
      </div>

      <div class="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h2 class="heading text-lg text-ink mb-3">Recente feedback</h2>
          <div class="ticket divide-y divide-ink/5" style="--ticket-bg:#FBF6EC;">
            ${feedbackList.length === 0 ? `<p class="p-5 text-sm text-ink/40">Nog geen feedback ontvangen.</p>` : feedbackList.map((f) => `
              <div class="p-4">
                <p class="text-sm text-ink/80">${esc(f.message)}</p>
                <p class="font-mono-tix text-[11px] text-ink/35 mt-1.5">${fmtDate(f.created_at)} &middot; ${esc(f.page || "?")} ${f.email ? `&middot; ${esc(f.email)}` : ""}</p>
              </div>`).join("")}
          </div>
        </div>
        <div>
          <h2 class="heading text-lg text-ink mb-3">Recente contactberichten</h2>
          <div class="ticket divide-y divide-ink/5" style="--ticket-bg:#FBF6EC;">
            ${messagesList.length === 0 ? `<p class="p-5 text-sm text-ink/40">Nog geen berichten ontvangen.</p>` : messagesList.map((m) => `
              <div class="p-4">
                <p class="text-sm font-semibold text-ink">${esc(m.name)} <span class="font-normal text-ink/40">&middot; ${esc(m.email)}</span></p>
                <p class="text-sm text-ink/70 mt-1">${esc(m.message)}</p>
                <p class="font-mono-tix text-[11px] text-ink/35 mt-1.5">${fmtDate(m.created_at)}</p>
              </div>`).join("")}
          </div>
        </div>
      </div>
    </div>`);

  document.getElementById("adminSearchBtn").addEventListener("click", async () => {
    const q = document.getElementById("adminEventSearch").value.trim();
    const resultsEl = document.getElementById("adminEventResults");
    if (!q) { resultsEl.innerHTML = ""; return; }
    resultsEl.innerHTML = `<p class="text-sm text-ink/40">Zoeken…</p>`;
    try {
      const results = await db.adminSearchEvents(q);
      if (results.length === 0) { resultsEl.innerHTML = `<p class="text-sm text-ink/40">Niets gevonden.</p>`; return; }
      resultsEl.innerHTML = `<div class="ticket divide-y divide-ink/5" style="--ticket-bg:#FBF6EC;">${results.map((ev) => `
        <div class="p-4">
          <p class="font-medium text-ink">${esc(ev.title)}</p>
          <p class="font-mono-tix text-xs text-ink/40 mt-1">code: ${esc(ev.code)}</p>
          <p class="font-mono-tix text-xs text-ink/40">eigenaar-id: ${esc(ev.owner_id)}</p>
          <p class="font-mono-tix text-xs text-ink/40">aangemaakt: ${fmtDate(ev.created_at)}</p>
        </div>`).join("")}</div>`;
    } catch (err) {
      resultsEl.innerHTML = `<p class="text-sm text-coral">${esc(err.message)}</p>`;
    }
  });

  function renderUsers(query) {
    const q = (query || "").trim().toLowerCase();
    const filtered = q
      ? users.filter((u) => (u.name || "").toLowerCase().includes(q) || (u.email || "").toLowerCase().includes(q))
      : users;
    const wrap = document.getElementById("adminUsersWrap");
    if (filtered.length === 0) {
      wrap.innerHTML = `<p class="p-5 text-sm text-ink/40">Geen gebruikers gevonden.</p>`;
      return;
    }
    wrap.innerHTML = filtered.map((u) => `
      <div class="p-4 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="font-medium text-ink truncate">${esc(u.name)} ${u.is_admin ? `<span class="text-[10px] font-mono-tix uppercase bg-teal/10 text-teal px-1.5 py-0.5 rounded">admin</span>` : ""}</p>
          <p class="text-xs text-ink/40 truncate">${esc(u.email)}</p>
          <p class="font-mono-tix text-[11px] text-ink/35 mt-0.5">${fmtDate(u.created_at)} &middot; ${u.event_count} evenement${u.event_count === 1 ? "" : "en"}</p>
        </div>
        ${u.is_admin ? "" : `<button data-delete-user="${u.id}" data-user-name="${esc(u.name)}" class="text-xs font-semibold text-coral border border-coral/30 rounded-full px-3 py-1.5 hover:bg-coral/5 shrink-0">Verwijderen</button>`}
      </div>`).join("");

    wrap.querySelectorAll("[data-delete-user]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetId = btn.getAttribute("data-delete-user");
        const targetName = btn.getAttribute("data-user-name");
        const sure = await showConfirm({
          title: "Account verwijderen?",
          message: `Het account van "${targetName}" en al zijn evenementen/aanwezigen worden definitief verwijderd. Dit kan niet ongedaan gemaakt worden.`,
          confirmText: "Ja, definitief verwijderen",
          danger: true,
        });
        if (!sure) return;
        btn.disabled = true; btn.textContent = "Bezig…";
        try {
          await db.adminDeleteUser(targetId);
          toast(`Account van "${targetName}" verwijderd.`);
          const idx = users.findIndex((u) => u.id === targetId);
          if (idx > -1) users.splice(idx, 1);
          renderUsers(document.getElementById("adminUserSearch").value);
        } catch (err) {
          toast(err.message || "Verwijderen is niet gelukt.", "error");
          btn.disabled = false; btn.textContent = "Verwijderen";
        }
      });
    });
  }
  renderUsers("");
  document.getElementById("adminUserSearch").addEventListener("input", (e) => renderUsers(e.target.value));
}

export function pageNotFound() {
  app().innerHTML = shell(`
    <div class="min-h-[calc(100vh-72px)] flex items-center justify-center px-4 py-16">
      <div class="text-center max-w-md">
        <svg viewBox="0 0 140 100" class="mx-auto w-32 h-auto mb-6" fill="none">
          <rect x="20" y="14" width="70" height="52" rx="10" fill="white" stroke="#1C2321" stroke-opacity="0.1" stroke-width="2" transform="rotate(-6 55 40)"/>
          <path d="M45 32l16 16M61 32l-16 16" stroke="#E2574B" stroke-width="2.6" stroke-linecap="round" transform="rotate(-6 53 40)"/>
          <circle cx="106" cy="58" r="16" fill="#F2A73B"/>
          <text x="106" y="64" font-family="IBM Plex Mono, monospace" font-size="16" fill="white" text-anchor="middle">?</text>
        </svg>
        <p class="font-mono-tix text-xs tracking-widest uppercase text-coral mb-2">404</p>
        <h1 class="heading text-2xl sm:text-3xl text-ink">Deze pagina bestaat niet</h1>
        <p class="text-ink/60 mt-2">Misschien is de link verouderd, of typte je iets verkeerd.</p>
        <a href="/" class="mt-6 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Terug naar de homepage</a>
      </div>
    </div>`);
}

export function pageProfile() {
  if (!isLoggedIn()) { navigate("/login"); return; }

  const isGuest = !!state.user.is_anonymous;

  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-10">
      <p class="text-sm text-ink/40 mb-4"><a href="/dashboard" class="hover:text-teal">Overzicht</a> &rsaquo; Mijn profiel</p>
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="bg-teal rounded-2xl p-6 sm:p-8 lg:col-span-1">
          <h1 class="heading text-2xl font-bold text-white">Jouw gegevens</h1>
          <p class="text-white/90 mt-1 text-sm">Pas hier jouw eigen gegevens aan:</p>
        </div>
        <div class="border border-ink/10 rounded-xl p-6 lg:col-span-2">
          <label class="text-sm font-semibold text-ink/70">Naam</label>
          <input id="profName" type="text" value="${esc(state.profile?.name || "")}" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          <div class="mt-6 flex justify-end">
            <button id="profSaveBtn" class="btn bg-teal hover:bg-hoverteal text-white font-semibold px-6 py-3 rounded-full">Opslaan</button>
          </div>
        </div>
      </div>

      ${isGuest ? `
      <div class="mt-8 border-2 border-dashed border-amber rounded-xl p-6 max-w-2xl">
        <h2 class="heading text-lg font-bold text-ink">Je gebruikt een gast-demo</h2>
        <p class="text-sm text-ink/50 mt-1">Maak er een echt account van met e-mail en wachtwoord. Al je evenementen en aanwezigen blijven gewoon behouden.</p>
        <form id="upgradeForm" class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="text-sm font-semibold text-ink/70">Email</label>
            <input id="upgEmail" required type="email" placeholder="Email" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          </div>
          <div></div>
          <div>
            <label class="text-sm font-semibold text-ink/70">Wachtwoord</label>
            <input id="upgPassword" required type="password" minlength="8" placeholder="••••••••••" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          </div>
          <div>
            <label class="text-sm font-semibold text-ink/70">Bevestig wachtwoord</label>
            <input id="upgPassword2" required type="password" minlength="8" placeholder="••••••••••" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5" />
          </div>
          <button id="upgSubmit" type="submit" class="sm:col-span-2 btn bg-teal hover:bg-hoverteal text-white font-semibold px-6 py-3 rounded-full">Account activeren</button>
        </form>
      </div>` : `
      <div class="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl">
        <div class="border border-ink/10 rounded-xl p-6">
          <h2 class="heading text-lg text-ink">E-mailadres</h2>
          <p class="text-sm text-ink/50 mt-1 mb-3">Huidig: ${esc(state.user.email || "onbekend")}</p>
          <form id="emailForm" class="space-y-3">
            <input id="newEmail" type="email" required placeholder="Nieuw e-mailadres" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
            <button id="emailSubmit" type="submit" class="btn bg-teal hover:bg-hoverteal text-white font-semibold px-5 py-2.5 rounded-full text-sm">E-mailadres wijzigen</button>
          </form>
        </div>
        <div class="border border-ink/10 rounded-xl p-6">
          <h2 class="heading text-lg text-ink">Wachtwoord</h2>
          <p class="text-sm text-ink/50 mt-1 mb-3">Minstens 8 tekens, niet te voorspelbaar.</p>
          <form id="passwordForm" class="space-y-3">
            <input id="newPassword" type="password" required minlength="8" placeholder="Nieuw wachtwoord" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
            <input id="newPassword2" type="password" required minlength="8" placeholder="Bevestig nieuw wachtwoord" class="w-full rounded-lg border border-ink/10 px-3 py-2.5" />
            <button id="passwordSubmit" type="submit" class="btn bg-teal hover:bg-hoverteal text-white font-semibold px-5 py-2.5 rounded-full text-sm">Wachtwoord wijzigen</button>
          </form>
        </div>
      </div>`}

      <div class="mt-8 border-2 border-coral/20 rounded-xl p-6 max-w-2xl">
        <h2 class="heading text-lg text-coral">Account verwijderen</h2>
        <p class="text-sm text-ink/50 mt-1">Dit verwijdert je account en al je evenementen en aanwezigen definitief. Dit kan niet ongedaan gemaakt worden.</p>
        <button id="deleteAccountBtn" class="mt-4 btn bg-coral/10 hover:bg-coral/20 text-coral font-semibold px-5 py-2.5 rounded-full text-sm">Mijn account verwijderen</button>
      </div>
    </div>`);

  document.getElementById("profSaveBtn").addEventListener("click", async () => {
    const newName = document.getElementById("profName").value.trim();
    if (!newName) { toast("Naam mag niet leeg zijn.", "error"); return; }
    if (!(await showConfirm({
      title: "Naam wijzigen?",
      message: `Je naam wordt "${newName}".`,
      confirmText: "Ja, wijzigen",
    }))) return;
    try {
      await db.updateProfileName(state.user.id, newName);
      state.profile.name = newName;
      toast("Gegevens opgeslagen.");
      pageProfile();
    } catch (err) { toast(err.message, "error"); }
  });

  const upgradeForm = document.getElementById("upgradeForm");
  if (upgradeForm) upgradeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("upgEmail").value.trim().toLowerCase();
    const password = document.getElementById("upgPassword").value;
    const password2 = document.getElementById("upgPassword2").value;
    if (password !== password2) { toast("De twee wachtwoorden komen niet overeen.", "error"); return; }
    const issue = passwordIssue(password);
    if (issue) { toast(issue, "error"); return; }
    if (!(await showConfirm({
      title: "Account activeren?",
      message: `Je logt vanaf nu in met "${email}" en dit wachtwoord.`,
      confirmText: "Ja, activeren",
    }))) return;

    const btn = document.getElementById("upgSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.upgradeAnonymousAccount(email, password, state.profile?.name || "");
      toast("Account geactiveerd! Check je mailbox als er een bevestiging gevraagd wordt.");
      pageProfile();
    } catch (err) {
      toast(err.message || "Activeren is niet gelukt.", "error");
      btn.disabled = false; btn.textContent = "Account activeren";
    }
  });

  const emailForm = document.getElementById("emailForm");
  if (emailForm) emailForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const newEmail = document.getElementById("newEmail").value.trim().toLowerCase();
    if (!newEmail) { toast("Vul een e-mailadres in.", "error"); return; }
    if (!(await showConfirm({
      title: "E-mailadres wijzigen?",
      message: `Je logt vanaf nu in met "${newEmail}".`,
      confirmText: "Ja, wijzigen",
    }))) return;

    const btn = document.getElementById("emailSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.updateEmail(newEmail);
      toast("Check je mailbox om het nieuwe e-mailadres te bevestigen.");
    } catch (err) {
      toast(err.message || "Wijzigen is niet gelukt.", "error");
    } finally {
      btn.disabled = false; btn.textContent = "E-mailadres wijzigen";
    }
  });

  const passwordForm = document.getElementById("passwordForm");
  if (passwordForm) passwordForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw1 = document.getElementById("newPassword").value;
    const pw2 = document.getElementById("newPassword2").value;
    if (pw1 !== pw2) { toast("De twee wachtwoorden komen niet overeen.", "error"); return; }
    const issue = passwordIssue(pw1);
    if (issue) { toast(issue, "error"); return; }
    if (!(await showConfirm({
      title: "Wachtwoord wijzigen?",
      message: "Je huidige wachtwoord werkt daarna niet meer.",
      confirmText: "Ja, wijzigen",
    }))) return;

    const btn = document.getElementById("passwordSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.updatePassword(pw1);
      toast("Wachtwoord gewijzigd.");
      passwordForm.reset();
    } catch (err) {
      toast(err.message || "Wijzigen is niet gelukt.", "error");
    } finally {
      btn.disabled = false; btn.textContent = "Wachtwoord wijzigen";
    }
  });

  document.getElementById("deleteAccountBtn").addEventListener("click", async () => {
    if (!(await showConfirm({
      title: "Account verwijderen?",
      message: "Al je evenementen en aanwezigen gaan definitief verloren. Dit kan niet ongedaan gemaakt worden.",
      confirmText: "Ja, definitief verwijderen",
      danger: true,
    }))) return;

    const btn = document.getElementById("deleteAccountBtn");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.deleteMyAccount();
      toast("Je account is verwijderd.");
      navigate("/");
    } catch (err) {
      toast(err.message || "Verwijderen is niet gelukt. Probeer het later opnieuw.", "error");
      btn.disabled = false; btn.textContent = "Mijn account verwijderen";
    }
  });
}

/* =========================================================
   CONTACT / STATISCHE PAGINA'S
   ========================================================= */
export function pageContact() {
  app().innerHTML = shell(`
    <div class="bg-cream">
      <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-16">
        <h1 class="heading text-4xl sm:text-5xl font-extrabold text-red">Contact.</h1>
      </div>
    </div>
    <div class="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-2 gap-10">
      <div>
        <p class="text-sm text-ink/40 mb-3"><a href="/" class="hover:text-teal">Home</a> &rsaquo; Contact</p>
        <h2 class="heading text-2xl font-bold text-ink">We staan klaar voor u.</h2>
        <p class="text-ink/50 mt-3">Via het formulier kan je ons je vraag sturen. Als er iets niet duidelijk is, hoor ik het graag!</p>
        <div class="mt-6 flex items-center gap-3">
          <span class="h-9 w-9 rounded-full bg-yellow text-white flex items-center justify-center"><span class="inline-block w-4 h-4">${ICONS.mail}</span></span>
          <span class="text-ink/70">hallo@aanwezig.be</span>
        </div>
      </div>
      <form id="contactForm" class="space-y-4">
        <div>
          <label class="text-sm font-semibold text-ink/70">Naam</label>
          <input id="ctName" required type="text" placeholder="Naam *" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5 bg-ink/5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Email</label>
          <input id="ctEmail" required type="email" placeholder="Email *" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5 bg-ink/5" />
        </div>
        <div>
          <label class="text-sm font-semibold text-ink/70">Jouw bericht</label>
          <textarea id="ctMessage" required rows="5" maxlength="5000" placeholder="Jouw bericht *" class="mt-1 w-full rounded-lg border border-ink/10 px-3 py-2.5 bg-ink/5"></textarea>
        </div>
        <div class="absolute opacity-0 pointer-events-none -z-10" aria-hidden="true" style="position:absolute; left:-9999px;">
          <label>Website</label>
          <input id="ctWebsite" type="text" tabindex="-1" autocomplete="off" />
        </div>
        <button id="ctSubmit" type="submit" class="btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Verzenden</button>
      </form>
    </div>`);
  const f = document.getElementById("contactForm");
  if (f) f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("ctName").value.trim();
    const email = document.getElementById("ctEmail").value.trim();
    const message = document.getElementById("ctMessage").value.trim();
    if (isLikelySpam(document.getElementById("ctWebsite").value)) { toast("Bericht verzonden, bedankt!"); f.reset(); return; }
    if (!name || !email || !message) { toast("Vul alle velden in.", "error"); return; }
    const cd = checkCooldown("contact", 30);
    if (cd.blocked) { toast(`Even geduld — je kan over ${cd.wait} seconden opnieuw een bericht sturen.`, "error"); return; }

    const btn = document.getElementById("ctSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      await db.sendContactMessage(name, email, message);
      setCooldown("contact");
      toast("Bericht verzonden, bedankt!");
      f.reset();
    } catch (err) {
      toast(err.message || "Versturen is niet gelukt.", "error");
    } finally {
      btn.disabled = false; btn.textContent = "Verzenden";
    }
  });
}

export function pageStatic(title, paragraphs) {
  app().innerHTML = shell(`
    <div class="mx-auto max-w-screen-md px-4 sm:px-6 lg:px-8 py-16">
      <h1 class="heading text-3xl font-bold text-ink">${esc(title)}</h1>
      <div class="mt-6 space-y-4 text-gray-600 leading-relaxed">
        ${paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      </div>
    </div>`);
}

/* =========================================================
   PUBLIEKE UITNODIGING (gast RSVP, geen login nodig)
   ========================================================= */
export async function pageInvite(code, editToken) {
  app().innerHTML = shellPublic(`<div class="py-24 text-center text-ink/40 bg-mist min-h-screen">Laden…</div>`);

  let ev;
  try { ev = await db.getEventByCode(code); }
  catch (err) { ev = null; }

  if (!ev) {
    app().innerHTML = shellPublic(`
      <div class="min-h-screen bg-mist flex items-center justify-center px-4">
        <div class="mx-auto max-w-md py-16 text-center">
          <h1 class="heading text-2xl text-ink">Deze uitnodiging bestaat niet meer</h1>
          <p class="text-ink/60 mt-2">Vraag de organisator om een nieuwe link.</p>
          <a href="/" class="mt-6 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Terug naar de homepage</a>
        </div>
      </div>`);
    return;
  }

  // Wijzig-modus: iemand komt terug via zijn persoonlijke edit-link.
  let existing = null;
  if (editToken) {
    try { existing = await db.getAttendeeByToken(editToken); }
    catch (err) { existing = null; }
    if (!existing || existing.event_id !== ev.id) {
      app().innerHTML = shellPublic(`
        <div class="min-h-screen bg-mist flex items-center justify-center px-4">
          <div class="mx-auto max-w-md py-16 text-center">
            <h1 class="heading text-2xl text-ink">Deze wijzig-link is ongeldig</h1>
            <p class="text-ink/60 mt-2">Gebruik de link uit je oorspronkelijke bevestiging, of vul hieronder opnieuw in.</p>
            <a href="/uitnodiging/${code}" class="mt-6 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Nieuw antwoord invullen</a>
          </div>
        </div>`);
      return;
    }
  }

  let ownerName = "Onbekend";
  try { ownerName = (await db.getProfile(ev.owner_id)).name; } catch (err) { /* toon fallback */ }

  app().innerHTML = shellPublic(`
    <div class="min-h-screen bg-teal flex items-center justify-center px-4 py-12">
      <div class="ticket w-full max-w-lg p-8 sm:p-10" style="--ticket-bg:#0E3F3A; --notch-top:38%;">
        <div class="flex items-center justify-between">
          <a href="/" class="flex items-center gap-2">${logoSvg(24)}</a>
          <span class="font-mono-tix text-[11px] tracking-widest uppercase text-ink/40">Ticket &middot; ${esc(code.slice(0, 6))}</span>
        </div>

        <h1 class="heading text-3xl sm:text-4xl text-ink mt-5">${esc(ev.title)}</h1>
        <p class="mt-1.5 text-ink/50">Georganiseerd door <span class="text-coral font-semibold">${esc(ownerName)}</span></p>

        ${ev.place ? `
        <div class="mt-5">
          <p class="font-mono-tix text-xs uppercase tracking-widest text-ink/40 mb-1.5">Locatie</p>
          <p class="text-ink font-medium">${esc(ev.place)}</p>
          <div class="mt-2 rounded-xl overflow-hidden border border-ink/10">
            <iframe src="${mapsEmbedUrl(ev.place)}" width="100%" height="150" style="border:0; display:block;" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Kaart van ${esc(ev.place)}"></iframe>
          </div>
        </div>` : ""}

        ${ev.event_datetime ? `
        <div class="mt-4 flex items-center gap-5 text-sm text-ink/60 font-mono-tix">
          <span class="inline-flex items-center gap-1.5"><span class="w-3.5 h-3.5 inline-block">${ICONS.calendar}</span>${fmtDate(ev.event_datetime)}</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-3.5 h-3.5 inline-block">${ICONS.clock}</span>${fmtTime(ev.event_datetime)}</span>
        </div>` : ""}

        ${ev.description ? `<p class="mt-4 text-ink/70 leading-relaxed">${esc(ev.description)}</p>` : ""}
        <div class="mt-4 flex flex-wrap gap-3">
          ${ev.event_datetime ? `<button id="addToCalBtn" class="text-xs font-semibold text-teal border border-teal/30 rounded-full px-3.5 py-1.5 hover:bg-teal/5 inline-flex items-center gap-1.5"><span class="w-3.5 h-3.5 inline-block">${ICONS.calendar}</span> Toevoegen aan agenda</button>` : ""}
          ${ev.place ? `<a href="${mapsUrl(ev.place)}" target="_blank" rel="noopener" class="text-xs font-semibold text-teal border border-teal/30 rounded-full px-3.5 py-1.5 hover:bg-teal/5 inline-flex items-center gap-1.5"><span class="w-3.5 h-3.5 inline-block">${ICONS.route}</span> Routebeschrijving</a>` : ""}
        </div>

        <div class="mt-8 ticket-stub-divider pt-7">
          <p class="font-mono-tix text-xs uppercase tracking-widest text-ink/40 mb-4">${existing ? "Wijzig je reactie" : "Jouw reactie"}</p>
          <form id="inviteForm" class="space-y-4">
            <div>
              <label class="text-sm font-semibold text-ink/70">Jouw naam</label>
              <input id="gName" required type="text" maxlength="200" placeholder="Naam" value="${existing ? esc(existing.name) : ""}" class="mt-1 w-full rounded-xl border border-ink/10 px-3.5 py-3" />
            </div>
            <div>
              <label class="text-sm font-semibold text-ink/70 block mb-2">Ben je aanwezig?</label>
              <div class="flex gap-3">
                <button type="button" data-status="aanwezig" class="statusBtn flex-1 border-2 border-teal text-teal font-semibold rounded-full py-3">Ja, ik kom!</button>
                <button type="button" data-status="kan_niet" class="statusBtn flex-1 border-2 border-coral text-coral font-semibold rounded-full py-3">Kan niet</button>
              </div>
            </div>
            <div id="guestCountWrap" class="hidden">
              <label class="text-sm font-semibold text-ink/70">Met hoeveel personen kom je? <span class="text-ink/40 font-normal">(jezelf inbegrepen)</span></label>
              <input id="gGuestCount" type="number" min="1" max="30" value="${existing ? esc(existing.guest_count || 1) : 1}" class="mt-1 w-full rounded-xl border border-ink/10 px-3.5 py-3" />
            </div>
            <div>
              <label class="text-sm font-semibold text-ink/70">E-mailadres <span class="text-ink/40 font-normal">(optioneel)</span></label>
              <input id="gEmail" type="email" placeholder="jij@voorbeeld.be" value="${existing ? esc(existing.email || "") : ""}" class="mt-1 w-full rounded-xl border border-ink/10 px-3.5 py-3" />
              <p class="text-xs text-ink/35 mt-1">Enkel zodat de organisator je kan bereiken — wordt niet automatisch geverifieerd.</p>
            </div>
            <div>
              <label class="text-sm font-semibold text-ink/70">Opmerking (optioneel)</label>
              <textarea id="gOpmerking" rows="3" maxlength="2000" placeholder="Bv. allergieën, dieetwensen, ...">${existing ? esc(existing.opmerking || "") : ""}</textarea>
            </div>
            <button id="inviteSubmit" type="submit" class="btn w-full bg-coral hover:bg-hovercoral text-white font-semibold py-3.5 rounded-full">${existing ? "Antwoord bijwerken" : "Aanwezigheid invullen"}</button>
          </form>
        </div>
      </div>
    </div>`);

  // textarea kreeg zonet zijn waarde via innerHTML hierboven; class alsnog toevoegen
  const opmerkingEl = document.getElementById("gOpmerking");
  if (opmerkingEl) opmerkingEl.className = "mt-1 w-full rounded-xl border border-ink/10 px-3.5 py-3";

  const addToCalBtn = document.getElementById("addToCalBtn");
  if (addToCalBtn) addToCalBtn.addEventListener("click", () => {
    downloadIcs({
      title: ev.title,
      description: ev.description,
      place: ev.place,
      startIso: ev.event_datetime,
    });
  });

  let chosenStatus = existing ? existing.status : null;
  const guestCountWrap = document.getElementById("guestCountWrap");
  function paintStatusButtons() {
    document.querySelectorAll(".statusBtn").forEach((b) => {
      b.classList.remove("bg-teal", "bg-coral", "text-white");
      if (b.getAttribute("data-status") === chosenStatus) {
        b.classList.add(chosenStatus === "aanwezig" ? "bg-teal" : "bg-coral", "text-white");
      }
    });
    guestCountWrap.classList.toggle("hidden", chosenStatus !== "aanwezig");
  }
  if (chosenStatus) paintStatusButtons();

  document.querySelectorAll(".statusBtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      chosenStatus = btn.getAttribute("data-status");
      paintStatusButtons();
    });
  });
  document.getElementById("inviteForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("gName").value.trim();
    const opmerking = document.getElementById("gOpmerking").value.trim();
    const email = document.getElementById("gEmail").value.trim();
    let guestCount = parseInt(document.getElementById("gGuestCount").value, 10) || 1;
    if (chosenStatus !== "aanwezig") guestCount = 1; // enkel relevant als je effectief komt
    if (!name) { toast("Vul je naam in.", "error"); return; }
    if (!chosenStatus) { toast("Laat ons weten of je aanwezig bent.", "error"); return; }
    if (guestCount < 1) { toast("Aantal personen moet minstens 1 zijn.", "error"); return; }

    const btn = document.getElementById("inviteSubmit");
    btn.disabled = true; btn.textContent = "Bezig…";
    try {
      if (existing) {
        await db.updateAttendeeStatus(editToken, { name, status: chosenStatus, opmerking, guestCount, email });
        navigate("/uitnodiging/" + code + "/bedankt/" + editToken);
      } else {
        const row = await db.addAttendee(ev.id, { name, status: chosenStatus, opmerking, guestCount, email });
        navigate("/uitnodiging/" + code + "/bedankt/" + row.edit_token);
      }
    } catch (err) {
      toast(err.message || "Versturen is niet gelukt.", "error");
      btn.disabled = false; btn.textContent = existing ? "Antwoord bijwerken" : "Aanwezigheid invullen";
    }
  });
}

export async function pageInviteThanks(code, editToken) {
  let ev = null;
  try { ev = await db.getEventByCode(code); } catch (err) { /* toon generieke tekst */ }
  const editLink = editToken ? `#/uitnodiging/${code}/wijzig/${editToken}` : null;
  app().innerHTML = shellPublic(`
    <div class="min-h-[calc(100vh-56px)] flex items-center justify-center px-6 text-center py-16">
      <div>
        <div class="text-coral flex justify-center mb-4"><span class="inline-block w-12 h-12">${ICONS.confetti}</span></div>
        <h1 class="heading text-3xl font-bold text-ink">Bedankt voor je reactie!</h1>
        <p class="text-ink/50 mt-2">${ev ? `Je aanwezigheid voor "${esc(ev.title)}" is doorgegeven.` : "Je aanwezigheid is doorgegeven."}</p>
        <div class="flex items-center justify-center gap-4 mt-4 flex-wrap">
          ${ev && ev.event_datetime ? `<button id="thanksAddCalBtn" class="text-sm font-semibold text-teal underline inline-flex items-center gap-1.5"><span class="w-4 h-4 inline-block">${ICONS.calendar}</span> Toevoegen aan agenda</button>` : ""}
          ${editLink ? `<a href="${editLink}" class="text-sm font-semibold text-coral underline">Antwoord aanpassen</a>` : ""}
        </div>
        <a href="/" class="mt-6 inline-block btn bg-coral hover:bg-hovercoral text-white font-semibold px-6 py-3 rounded-full">Naar aanwezig.be</a>

        <div class="mt-10 pt-8 border-t border-ink/10 max-w-sm mx-auto">
          <p class="text-sm text-ink/60">Zelf ook een feestje of evenement organiseren?</p>
          <a href="/register" class="mt-3 inline-block text-sm font-semibold text-teal underline">Maak gratis je eigen evenement op aanwezig.be →</a>
        </div>
      </div>
    </div>`);

  const calBtn = document.getElementById("thanksAddCalBtn");
  if (calBtn && ev) calBtn.addEventListener("click", () => {
    downloadIcs({ title: ev.title, description: ev.description, place: ev.place, startIso: ev.event_datetime });
  });
}

function shellPublic(inner) {
  return testBanner() + inner;
}
