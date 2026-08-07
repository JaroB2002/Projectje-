# aanwezig.be — heropbouw met Supabase

Een werkende heropbouw van het aanwezigheidslijst-concept: accounts,
evenementen aanmaken, een unieke deel-link per evenement, en een publieke
RSVP-pagina voor gasten (geen account nodig om te reageren).

## Mapstructuur

```
uitgenodigd-app/
├── index.html            ← startpagina, laadt alles in
├── css/
│   └── style.css         ← eigen stijlen (naast Tailwind)
├── js/
│   ├── config.js         ← ⚠️ hier vul je je Supabase-gegevens in
│   ├── supabaseClient.js ← maakt de Supabase-client aan
│   ├── state.js          ← wie is er ingelogd
│   ├── nav.js            ← eenvoudige hash-router helpers
│   ├── helpers.js        ← kleine hulpfuncties (datum, slug, kopiëren, wachtwoord-check, ...)
│   ├── db.js             ← alle databank-queries (enige plek die Supabase aanspreekt)
│   ├── chrome.js         ← navbar, footer, banner, paginaschil
│   ├── pages.js          ← alle pagina's (landing, dashboard, event, RSVP, profiel, ...)
│   └── router.js         ← leest de URL en toont de juiste pagina
├── sql/
│   └── schema.sql         ← databankstructuur + beveiliging (RLS), voer 1x uit
└── supabase/
    └── functions/
        └── delete-account/index.ts   ← Edge Function voor "account verwijderen"
```

## Stap 1 — Supabase-project aanmaken

1. Ga naar [supabase.com](https://supabase.com) en maak een gratis project aan.
2. Open **SQL Editor** in het Supabase-dashboard, plak de volledige inhoud van
   `sql/schema.sql` erin, en klik **Run**. Dit maakt de tabellen `profiles`,
   `events`, `attendees`, `event_collaborators` en `messages` aan, met de
   juiste beveiligingsregels (Row Level Security) zodat:
   - iedereen een evenement mag *bekijken* via zijn deel-link (nodig voor de
     publieke RSVP-pagina, zonder login),
   - de organisator **en zijn mede-organisators** een evenement mogen
     *bewerken*, maar enkel de organisator mag het *verwijderen*,
   - enkel de organisator/mede-organisators de lijst van aanwezigen mogen
     *inzien*,
   - gasten zonder account een aanwezigheid mogen *toevoegen*, en hun eigen
     antwoord nadien nog mogen *wijzigen* via hun persoonlijke wijzig-link,
   - iedereen een contactbericht mag versturen.

   > **Dit bestand is veilig om meerdere keren te runnen.** Elke `create
   > policy` wordt eerst voorafgegaan door een `drop policy if exists`, dus
   > je krijgt nooit meer een "policy already exists"-foutmelding, ook niet
   > als je een eerdere versie van dit schema al had uitgevoerd.
3. Ga naar **Project Settings > API** en kopieer:
   - **Project URL**
   - **anon public** key (of **Publishable key** in de nieuwere Supabase-UI)

## Stap 2 — Configuratie invullen

Open `js/config.js` en vervang:

```js
export const SUPABASE_URL = "https://JOUW-PROJECT-REF.supabase.co";
export const SUPABASE_ANON_KEY = "JOUW-ANON-PUBLIC-KEY";
```

door je eigen waarden uit Supabase.

> Voor Supabase-projecten die standaard e-mailbevestiging vereisen: zorg dat
> je in **Authentication > Providers > Email** "Confirm email" uitschakelt
> tijdens het testen, anders moet elk nieuw account eerst een bevestigingsmail
> aanklikken voor het kan inloggen.

### Gratis demo zonder account

De landingspagina heeft een knop "Probeer eerst gratis een demo-evenement —
geen account nodig". Die gebruikt **anonieme Supabase-authenticatie**. Dat
staat standaard **uit** — zet 'm aan via:

**Authentication > Providers > Anonymous Sign-ins** → aanzetten.

Zonder die instelling krijgt de bezoeker een foutmelding bij het klikken op
die knop. Een bezoeker die zo'n gast-sessie start, kan op zijn profielpagina
zijn account later omzetten naar een echt account met e-mail + wachtwoord —
al zijn evenementen blijven daarbij gewoon behouden.

### Inloggen met Google

Ja, dat kan, en de knop staat al klaar op de login- en registratiepagina. Om
'm werkend te krijgen:

1. Maak een OAuth-cliënt aan in de [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   (type: "Web application").
2. Zet als **Authorized redirect URI**: `https://JOUW-PROJECT-REF.supabase.co/auth/v1/callback`
   (Supabase toont je dit exacte adres ook zelf in stap 3).
3. Ga in Supabase naar **Authentication > Providers > Google**, zet 'm aan, en
   vul de **Client ID** en **Client Secret** van Google in.
4. Dat is alles — de knop in de app roept gewoon `signInWithOAuth({provider: 'google'})`
   aan, verder is er niets in de code aan te passen.

Zonder deze setup krijgt een bezoeker die op "Verder met Google" klikt een
foutmelding — logisch, want Supabase weet dan nog niet hoe het bij Google
moet aankloppen.

### Account verwijderen (Edge Function)

Een gebruiker kan zijn account definitief verwijderen via zijn profielpagina.
Dat *moet* server-side gebeuren — de front-end (anon key) mag nooit een
account verwijderen, enkel de **service_role key** kan dat, en die hoort
nooit in browser-code thuis. Daarom draait dit via een kleine **Supabase Edge
Function**.

Deployen (eenmalig, met de [Supabase CLI](https://supabase.com/docs/guides/cli)):

```bash
supabase login
supabase link --project-ref JOUW-PROJECT-REF
supabase functions deploy delete-account
```

De function gebruikt automatisch de `SUPABASE_URL`, `SUPABASE_ANON_KEY` en
`SUPABASE_SERVICE_ROLE_KEY` die Supabase's Edge Functions-omgeving altijd al
meegeeft — je hoeft daar zelf niets voor in te stellen.

Geen zin in de CLI? Je kan de inhoud van
`supabase/functions/delete-account/index.ts` ook gewoon plakken in
**Edge Functions > New function** in het Supabase-dashboard.

Zonder deze function krijgt een gebruiker die zijn account probeert te
verwijderen een foutmelding.

### Buy Me a Coffee

Zet je eigen link in `js/config.js` bij `BUY_ME_A_COFFEE_URL`. Laat het leeg
(`""`) om de knop in de footer te verbergen.

## Stap 3 — Lokaal draaien

Omdat de app met ES-modules werkt (`import`/`export` tussen de bestanden in
`js/`), kan je `index.html` **niet** zomaar dubbelklikken — browsers blokkeren
module-imports via `file://` om veiligheidsredenen. Start in plaats daarvan
een lokale server, en let op de twee punten hieronder — dit zijn de twee
meest voorkomende opstartproblemen.

**1. Start de server ALTIJD vanuit de `uitgenodigd-app`-map zelf, nooit
vanuit een bovenliggende map.** De app verwacht om op de "root" te draaien
(dus `http://localhost:5500/`, niet `http://localhost:5500/uitgenodigd-app/`).
Staat er een submap in de URL, dan krijg je een blanco pagina met fouten
zoals *"Refused to apply style... MIME type"* en 404's op `router.js` —
de app zoekt dan zijn eigen bestanden op de verkeerde plek.

- **VS Code Live Server**: open niet een map die `uitgenodigd-app` als
  submap bevat, maar doe **File → Open Folder…** en selecteer de
  `uitgenodigd-app`-map zélf als workspace. Klik dan pas op "Go Live".
- **Command line**: `cd uitgenodigd-app` vóór je een server start.

**2. De server moet elke URL laten terugvallen op `index.html`
("SPA-fallback")** — nodig sinds de overstap naar "echte" URL's (`/dashboard`
i.p.v. `#/dashboard`, zie de SEO-sectie verderop). Zonder dit krijg je een
404 bij een harde refresh op een pagina die niet je startpagina is.

```bash
cd uitgenodigd-app
npx serve -s .
```

De `-s`-vlag (single-page-app mode) zorgt voor die fallback. **Gewoon**
`python3 -m http.server` of `npx serve .` **zonder** `-s` werkt voor de
startpagina, maar geeft een 404 zodra je een sub-pagina herlaadt.

VS Code Live Server ondersteunt standaard geen SPA-fallback — dat merk je
pas als je een sub-pagina herlaadt (niet bij het eerste openen). Voor dit
project is `npx serve -s .` daarom de veiligste keuze; gebruik Live Server
enkel als je weet dat je niet gaat herladen op een sub-pagina.

## Stap 4 — Live zetten (optioneel)

Dit is een pure front-end (geen build-stap nodig), dus je kan de hele map
gewoon droppen op:

- **Netlify** — de meegeleverde `_redirects` (in de hoofdmap) regelt de
  SPA-fallback automatisch, niets extra te doen.
- **Vercel** — idem, via het meegeleverde `vercel.json`.
- **GitHub Pages** — vraagt een extra trucje (een 404.html die doorstuurt
  naar index.html) omdat GitHub Pages geen native SPA-fallback ondersteunt;
  zoek op "GitHub Pages SPA fallback 404.html" voor een pasklare oplossing
  als je per se GitHub Pages wil gebruiken. Netlify of Vercel is voor dit
  project eenvoudiger.

Zorg dat `js/config.js` de juiste Supabase-gegevens bevat vóór je publiceert.
Vergeet ook niet `https://aanwezig.be` (of je eigen domeinnaam) door te
voeren in `index.html`, `robots.txt` en `sitemap.xml` als je onder een ander
domein publiceert.

## SEO — wat er is aangepakt en waarom

**De belangrijkste wijziging: geen hash-routing meer.** Voorheen gebruikte
de app URL's zoals `aanwezig.be/#/contact`. Google negeert alles ná een `#`
in een URL — voor zoekmachines was elke "pagina" van de app dus exact
dezelfde ene URL. De app gebruikt nu de browser's History API, met echte
paden zoals `aanwezig.be/contact`. Dat vraagt wel de SPA-fallback hierboven.

Verder aangepakt:
- **Dynamische `<title>` en meta-omschrijving per pagina** (`js/seo.js`,
  `setPageMeta()`), zodat elke "pagina" een eigen, relevante titel heeft
  i.p.v. overal dezelfde.
- **Open Graph- en Twitter-tags**, zodat gedeelde links er netjes uitzien
  op WhatsApp/LinkedIn/social media.
- **Structured data (schema.org)**: een `WebApplication`-blok voor de hele
  site, en een `FAQPage`-blok voor de veelgestelde-vragen-sectie op de
  landingspagina — dit kan helpen bij featured snippets en AI-overzichten.
- **`robots.txt` en `sitemap.xml`** in de hoofdmap.
- **Uitgebreidere, trefwoord-rijke inhoud** op de landingspagina: een
  sectie met concrete evenement-types (verjaardagen, BBQ's, huiswarmings,
  bruiloften, bedrijfsevents, buurtfeesten) en een FAQ-sectie.

**Wat dit NIET oplost, en waarom dat oké is voor dit project:** pagina's
achter een login (dashboard, event-beheer) horen sowieso niet geïndexeerd
te worden — die staan bewust in `robots.txt` op "Disallow". De publieke
uitnodigingspagina's (`/uitnodiging/CODE`) zijn persoonlijke, wegwerplinks
met andermans naam/adres erop — die wil je nooit in Google terugvinden,
dus die zijn evenmin een SEO-doelwit. De landingspagina is en blijft de
enige pagina waar SEO er echt toe doet, en die krijgt nu de meeste aandacht.

**Voor verdere lokale vindbaarheid** (dus dat je opduikt bij zoekopdrachten
zoals "aanwezigheidslijst maken België"): zet ook een gratis **Google
Bedrijfsprofiel** op — dat werkt volledig los van deze website, maar
versterkt elkaar wel, en is voor een nieuwe site vaak de snelste manier om
sneller zichtbaar te worden dan puur via de website zelf.

## Wachtwoord-regels

Bij registreren, het activeren van een gast-account, en het wijzigen van een
wachtwoord wordt gecontroleerd op: minstens 8 tekens, geen simpele reeksen
(`12345678`), geen herhaald cijfer, en geen veelgebruikte wachtwoorden zoals
`wachtwoord123`. Dit gebeurt client-side in `js/helpers.js` (`passwordIssue`)
— wil je dit strenger maken, pas die functie aan.

## Exporteren naar Google Drive (optioneel)

Naast de gewone CSV-download kan een organisator de aanwezigenlijst ook
rechtstreeks naar zijn **eigen** Google Drive exporteren. Dit staat **uit**
tenzij je het instelt:

1. Ga naar **Google Cloud Console → APIs & Services → Credentials** — je
   kan dezelfde OAuth-cliënt hergebruiken die je al hebt voor "Verder met
   Google" (die uit de eerdere setup-stappen).
2. Zorg dat bij die cliënt onder **Authorized JavaScript origins** je
   domein staat (bv. `https://aanwezig.be`, en `http://localhost:5500` voor
   lokaal testen) — dit is een ANDER veld dan de redirect-URI's die je al
   instelde, specifiek nodig voor deze in-browser-autorisatie.
3. Kopieer de **Client ID** (dezelfde lange string die eindigt op
   `.apps.googleusercontent.com`) naar `GOOGLE_OAUTH_CLIENT_ID` in
   `js/config.js`.
4. Activeer de **Google Drive API** voor je project onder **APIs & Services
   → Library** (zoek "Google Drive API" → Enable) — zonder dit werkt de
   upload niet.

Hoe dit werkt: de knop vraagt via Google's eigen inlogvenster een **apart,
beperkt toestemmingsscope** (`drive.file`) — dat geeft de app enkel toegang
tot bestanden die de app zelf aanmaakt, nooit tot de rest van iemands Drive.
Dit is volledig los van Supabase's eigen Google-login.

## Veiligheid — wat er is gecontroleerd en gehard

Bij het uitbreiden van de app heb ik een grondige veiligheidsdoorloop gedaan:

- **CSV-formule-injectie gefixt** — een cel die begint met `=`, `+`, `-` of `@`
  (bv. iemand die `=HYPERLINK(...)` als naam invult) wordt bij export nu
  onschadelijk gemaakt, anders zou dat als actieve formule openen in
  Excel/Google Sheets.
- **Lengte-limieten op alle tekstvelden** (titel, beschrijving, naam,
  opmerking, berichten, ...) — voorkomt dat iemand onbeperkte hoeveelheden
  tekst kan posten via de publieke insert-policies.
- **Bovengrens op "aantal personen"** (max 50) — nu ook op databankniveau
  afgedwongen, niet enkel client-side (die laatste kan je altijd omzeilen
  door de API rechtstreeks aan te spreken).
- **Rate limiting** op het contact- en feedbackformulier: een onzichtbare
  honeypot (vangt bots die elk veld invullen) + een afkoelperiode van 30
  seconden per browser. Dit stopt casual spam, geen doelgerichte aanval —
  daarvoor zou je een captcha (bv. Cloudflare Turnstile) of
  server-side rate limiting nodig hebben.
- **XSS**: alle plekken waar tekst van gebruikers/gasten getoond wordt, gaan
  door de `esc()`-functie — gecontroleerd en bevestigd overal correct
  toegepast, ook binnenin de modal-dialogen.
- **SQL-injectie**: niet mogelijk in deze opzet — alle databank-queries lopen
  via Supabase's query-builder (parameterized queries), nergens wordt een
  query met tekst-aan-elkaar-plakken opgebouwd.

## Admin-inzichtdashboard

Er is een verborgen dashboard (`/dashboard/admin`) met: totaal aantal
gebruikers/evenementen/RSVP's, de meest recente feedback en
contactberichten, een zoekfunctie om een evenement op te zoeken op titel
of code (handig bij troubleshooting), **en nu ook een volledige
gebruikerslijst** (naam, e-mail, aanmaakdatum, aantal evenementen) met een
**"Verwijderen"-knop per gebruiker** — zodat je bij problemen (spam-account,
misbruik, ...) meteen kan ingrijpen zonder in de Supabase Table Editor te
moeten graven.

**Belangrijk over de beveiliging hiervan**: een `is_admin`-vlag op je
profiel bepaalt de toegang. Dit veld is **met opzet onmogelijk in te stellen
via de app zelf** — zelfs niet door de API rechtstreeks aan te spreken. Dat
wordt afgedwongen door een databank-trigger, niet door de front-end-code (die
kan je toch niet vertrouwen als beveiliging). De enige manier om jezelf
admin te maken is via een rechtstreekse SQL-opdracht:

```sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'jouw-email@example.com');
```

**Er kan bovendien nooit meer dan 1 admin-account tegelijk bestaan in de
hele app** — niet per ongeluk, en ook niet met opzet. Dit wordt afgedwongen
door een databank-constraint (`only_one_admin_allowed`), niet enkel door de
instructie hierboven te volgen. Een tweede account proberen admin te maken
(via de app, de API, of zelfs een 2de SQL-opdracht) faalt met een
duidelijke foutmelding. Ik heb dit geverifieerd met een echte Postgres-test:
de eerste admin lukt altijd, elke volgende poging — via `INSERT` of
`UPDATE` — wordt geweigerd. Wil je ooit de admin-rol overdragen naar een
ander account? Zet dan eerst het huidige admin-account terug op `false`,
en pas daarna het nieuwe account op `true`.

**De gebruikerslijst en het verwijderen van een account gaan een stap
verder qua beveiliging**: de check "is deze aanroeper wel een admin?"
gebeurt niet enkel in de app, maar ook **binnen de databank-functie zelf**
(`admin_list_users`) en **binnen de Edge Function zelf**
(`delete-account`, met de service_role key, die nooit in de browser komt).
Dat betekent: zelfs iemand die de front-end code leest en de API
rechtstreeks probeert aan te spreken, komt er niet in — geverifieerd met
een test waarbij een gewone gebruiker expliciet probeerde de gebruikerslijst
op te vragen en een ander account te verwijderen, en dat werd allebei
geweigerd.

**Vergeet niet de Edge Function opnieuw te deployen** — die is aangepast om
ook een ander account te kunnen verwijderen (enkel voor een admin):

```bash
supabase functions deploy delete-account
```

Voer dit 1x uit in de **SQL Editor** nadat je zelf een account hebt
aangemaakt. Daarna verschijnt "Admin" in je profielmenu.

## Wachtwoord vergeten

Op de inlogpagina staat nu een "Wachtwoord vergeten?"-link. Dit gebruikt
Supabase's **eigen ingebouwde transactionele e-mail** (dus geen Resend of
andere dienst nodig, dit is iets anders dan de app-eigen e-mailfuncties
zoals herinneringen zouden vragen) — Supabase verstuurt zelf een link, en
die brengt de gebruiker naar `/reset-wachtwoord` om een nieuw wachtwoord in
te stellen.

> Check zeker even in **Authentication > Email Templates** in je
> Supabase-dashboard of de "Reset Password"-template aanstaat en er
> normaal uitziet — dat is standaard aan, maar de moeite waard om 1x te
> bekijken.

## Design-polish

- **Nieuwe "probleem"-sectie op de landingspagina** — vóór de oplossing
  uitgelegd wordt, staat er nu eerst waarom dit een probleem is dat je
  herkent (WhatsApp-chaos, geen duidelijk totaal, mensen die "toch wel
  komen" zonder het te laten weten). Klassieke marketing-opbouw:
  probleem → oplossing, i.p.v. enkel het product uitleggen.
- **Het dashboard-voorbeeld op de landingspagina is grondig herwerkt** —
  van abstracte grijze balkjes naar een veel gedetailleerdere, herkenbare
  weergave die dicht bij de echte app-schermen aanleunt (met een schaduw,
  echte kleurcodes, en tekst die op echte titels lijkt i.p.v. kale
  streepjes).
- **De illustratie bij login/registreren is vervangen** door een
  envelop-met-wax-zegel-concept — warmer en herkenbaarder dan het vorige
  mini-dashboard, en een ander idee dan de dashboard-illustratie
  hierboven, zodat het niet als een herhaling aanvoelt.

**Wil je liever een echte foto naast het login/registreer-formulier?** Dat
kan zeker — vervang dan de `<svg>...</svg>` in de `authSideVisual()`-functie
(bovenaan in `js/pages.js`) door een `<img>`-tag. Een paar tips:
- Zoek op [unsplash.com](https://unsplash.com) of [pexels.com](https://pexels.com)
  — **beide volledig gratis voor commercieel gebruik, geen naamsvermelding
  verplicht.** Let bij Unsplash wel op: resultaten met het label
  **"Unsplash+"** zijn een betaalde laag — kies enkel foto's met een gewone
  "Download"-knop.
- Download de foto zelf (niet rechtstreeks naar de Unsplash-URL linken —
  die kan zonder waarschuwing veranderen of verdwijnen), zet 'm in een
  nieuwe map `images/` in dit project, en verwijs ernaar met
  bv. `<img src="/images/auth-foto.jpg" class="rounded-[2rem] w-full h-auto object-cover" />`.
- Zoek in de richting van: warme, informele sfeerbeelden van mensen samen
  aan tafel/aan het vieren — dat sluit het best aan bij waar deze tool voor
  gebruikt wordt.

- **Eigen bevestigingsdialogen** (`js/modal.js`, `showConfirm()`) i.p.v. de
  lelijke browser-native `confirm()`/`alert()` — gebruikt op elke destructieve
  of belangrijke actie (uitloggen, verwijderen, gegevens wijzigen).
- **Geen platform-emoji meer** — een eigen, consistente SVG-iconenset
  (`ICONS` in `js/chrome.js`) vervangt alle emoji doorheen de app, van
  statuscirkels tot evenement-categorieën. Icons hebben bewust ook een
  expliciete `width`/`height`-attribuut naast de Tailwind-classes, zodat ze
  altijd normaal renderen zelfs als Tailwind's CDN eventjes traag/onbereikbaar
  is.
- **Favicon** (`favicon.svg`) — een kleine versie van het ticket-logo.
- **Een echte OG-share-afbeelding** (`og-image.png`, 1200×630) — zodat een
  gedeelde link er ook goed uitziet op WhatsApp/social media. Wil je 'm
  aanpassen? Het bronbestand met de HTML/CSS-opzet staat niet in de
  projectmap (enkel de uiteindelijke afbeelding) — geef gerust een seintje
  als je 'm wil laten herbouwen met andere tekst/data.
- **Dashboard**: evenementen zijn nu opgesplitst in **Aankomend** en
  **Afgelopen** (evenementen zonder datum tellen als "aankomend"), en de
  kaarten tonen nu ook kleine iconen bij datum/locatie i.p.v. kale tekst.

## Nieuwe organisator-features

**Aanwezigheidsgeschiedenis** — de aanwezigenlijst toont nu wanneer iemand
voor het eerst reageerde, en of hij zijn antwoord nadien wijzigde ("Bevestigd
op 12 mei · gewijzigd op 18 mei (was: Kan niet)"). Dit werkt via een
persoonlijke, geheime wijzig-link die elke gast na zijn RSVP krijgt (te zien
op de bedankt-pagina) — geen naam-matching of raadwerk nodig, en de volledige
gastenlijst wordt nooit aan bezoekers getoond.

**Verwijderen vraagt nu een expliciete bevestiging** — een gast verwijderen
uit de aanwezigenlijst toont eerst een inline "Weet je het zeker?"-balkje,
in plaats van meteen te verwijderen op 1 klik.

**Privé-notities per gast** ("zit aan tafel 4") — enkel zichtbaar voor de
organisator, en beïnvloedt nooit de "gewijzigd op"-geschiedenis van de gast
zelf (een databank-trigger zorgt daarvoor).

**Evenement dupliceren** — handig voor jaarlijks terugkerende feestjes. Maakt
een kopie met een nieuwe deel-link; aanwezigen worden niet meegekopieerd.

**CSV-export** van de aanwezigenlijst, met alle statussen en tijdstippen —
opent probleemloos in Excel of Google Sheets.

**Mede-organisators** — voeg iemand toe (via zijn e-mailadres) die het
evenement mee mag beheren: aanwezigen bekijken/bewerken, event-gegevens
aanpassen. Enkel de oorspronkelijke eigenaar kan het evenement verwijderen of
andere mede-organisators toevoegen/verwijderen. De persoon moet al een
account hebben — er wordt nooit een e-mailadres publiek prijsgegeven, de
zoekfunctie (`find_user_by_email` in `sql/schema.sql`) geeft enkel naam + id
terug, nooit het e-mailadres zelf.

## Nieuwe gast-features

- **Aantal personen per RSVP** (plus-one/gezin) — verschijnt zodra een gast
  "Ja, ik kom!" kiest. De organisator ziet zowel het aantal RSVP's als het
  totale aantal personen (bv. "3 aanwezig (7 personen)"), en de
  dashboard-statistiek "Mensen komen totaal" telt nu ook het aantal personen,
  niet enkel het aantal reacties.
- **Optioneel e-mailadres bij een RSVP** — puur zodat de organisator de gast
  kan bereiken. **Wordt bewust niet geverifieerd** (geen bevestigingsmail) —
  dat zou een e-maildienst zoals Resend vereisen. Overweeg dit samen te
  bouwen met de eerder besproken automatische-herinneringen-feature, die
  toch al zo'n dienst nodig heeft.
- **Antwoord achteraf wijzigen** via dezelfde persoonlijke link (zie hierboven).
- **"Toevoegen aan agenda"**-knop op de RSVP-pagina en de bedankt-pagina —
  genereert een `.ics`-bestand, werkt met Google Agenda, Outlook, Apple
  Agenda, ...
- **Routebeschrijving** — een "Route"-link naast de locatie opent Google Maps.
- Op de bedankt-pagina staat nu ook een **"Maak gratis je eigen evenement"**-
  oproep — handig als groei-kanaal.

## Testfase-banner & feedback-knopje

Bovenaan elke pagina staat nu een banner die aangeeft dat aanwezig.be in
testfase zit, met een link naar het contactformulier. Een bezoeker kan 'm
wegklikken (bewaard via `localStorage`, blijft dus weg bij een volgend bezoek
in dezelfde browser).

Rechtsonder staat daarnaast een los **feedback-knopje**, permanent zichtbaar
tijdens het navigeren (het zit bewust buiten de paginawissels, zodat het niet
steeds opnieuw moet openen/sluiten). Feedback komt in een aparte
`feedback`-tabel terecht (naam-los, optioneel e-mailadres, en de pagina
waarop het gegeven werd) — te bekijken via **Table Editor** in Supabase,
net als de contactberichten.

Wil je de bannertekst aanpassen, of de dismiss-knop weghalen? Dat zit in
`js/chrome.js` (`testBanner()`). Het feedback-knopje zelf zit in dezelfde
file (`injectFeedbackWidget()`).

## Wat is er nog een bewuste vereenvoudiging?

- De deel-link (`code`) van een evenement werkt als toegangssleutel. Wie de
  link heeft, kan reageren. De `events`-tabel is technisch "publiek leesbaar"
  in de databank (nodig zodat de RSVP-pagina zonder login werkt); de app zelf
  vraagt altijd gericht op `id`/`code`, maar hou er rekening mee dat dit geen
  echte per-rij-geheimhouding is.
- Contactformulier stuurt geen echte e-mail — berichten komen in de
  `messages`-tabel terecht, die je bekijkt via **Table Editor** in Supabase.
  Wil je een e-mailnotificatie bij een nieuw bericht? Dat kan met een
  database-webhook naar een Edge Function die bv. Resend aanroept.
- Geen wachtwoord-reset-flow via e-mail (het "wachtwoord vergeten"-scenario)
  — dat kan wel in Supabase zelf via `resetPasswordForEmail`, maar zit nog
  niet in de UI.
- De persoonlijke wijzig-link van een gast (net als de deel-link van een
  evenement) werkt via een geheime, niet-raadbare token — wie de link heeft,
  kan het antwoord wijzigen. Verlies je gast die link, dan kan hij gewoon
  opnieuw via de gewone deel-link reageren (dat maakt een nieuwe, aparte
  rij aan — dat is bewust zo gehouden, zie de bespreking eerder in dit
  gesprek over waarom automatisch naam-matchen geen goed idee is).
- Mede-organisator toevoegen kan enkel als die persoon al een account heeft.
  Er is (bewust) geen manier om iemand zonder account uit te nodigen als
  mede-organisator — dat zou een aparte uitnodigings-e-mail vereisen.
