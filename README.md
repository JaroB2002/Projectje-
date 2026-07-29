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
een simpele lokale server vanuit de `uitgenodigd-app`-map, bijvoorbeeld:

```bash
npx serve .
# of
python3 -m http.server 8080
```

en open dan `http://localhost:8080` (of het poortnummer dat getoond wordt).

Werk je in VS Code? De extensie **Live Server** doet hetzelfde met 1 klik.

## Stap 4 — Live zetten (optioneel)

Dit is een pure front-end (geen build-stap nodig), dus je kan de hele map
gewoon droppen op:

- **Netlify** (drag & drop de map op app.netlify.com/drop)
- **Vercel**
- **GitHub Pages**

Zorg dat `js/config.js` de juiste Supabase-gegevens bevat vóór je publiceert.

## Wachtwoord-regels

Bij registreren, het activeren van een gast-account, en het wijzigen van een
wachtwoord wordt gecontroleerd op: minstens 8 tekens, geen simpele reeksen
(`12345678`), geen herhaald cijfer, en geen veelgebruikte wachtwoorden zoals
`wachtwoord123`. Dit gebeurt client-side in `js/helpers.js` (`passwordIssue`)
— wil je dit strenger maken, pas die functie aan.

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

- **Antwoord achteraf wijzigen** via dezelfde persoonlijke link (zie hierboven).
- **"Toevoegen aan agenda"**-knop op de RSVP-pagina en de bedankt-pagina —
  genereert een `.ics`-bestand, werkt met Google Agenda, Outlook, Apple
  Agenda, ...
- **Routebeschrijving** — een "Route"-link naast de locatie opent Google Maps.
- Op de bedankt-pagina staat nu ook een **"Maak gratis je eigen evenement"**-
  oproep — handig als groei-kanaal.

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
