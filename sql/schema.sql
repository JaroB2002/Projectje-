-- =========================================================
-- uitgenodigd.be — Supabase database schema
-- Plak dit volledig in: Supabase Dashboard > SQL Editor > New query > Run
-- =========================================================

-- ---------------------------------------------------------
-- 1. PROFILES  (1 rij per gebruiker, gekoppeld aan auth.users)
-- ---------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null default 'Naamloos',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profielen zijn publiek leesbaar" on public.profiles;
create policy "Profielen zijn publiek leesbaar"
  on public.profiles for select
  using (true);

drop policy if exists "Gebruikers kunnen enkel hun eigen profiel wijzigen" on public.profiles;
create policy "Gebruikers kunnen enkel hun eigen profiel wijzigen"
  on public.profiles for update
  using (auth.uid() = id);

-- ---------------------------------------------------------
-- 1b. ADMIN-VLAG — enkel instelbaar via de SQL Editor, NOOIT via de app
--
-- Belangrijk: de update-policy hierboven laat toe dat je je EIGEN rij
-- wijzigt (bv. je naam) — maar zonder extra bescherming zou dat ook
-- betekenen dat je via een rechtstreekse API-aanroep `is_admin: true` op
-- jezelf zou kunnen zetten! Deze trigger zet is_admin altijd stiekem terug
-- naar de oude waarde zodra de wijziging via de normale app/API gebeurt
-- (dus via de 'authenticated'-rol). Enkel een rechtstreekse SQL-aanroep in
-- de Supabase SQL Editor (geen JWT-context, dus auth.role() is dan leeg)
-- kan is_admin dus effectief veranderen.
-- ---------------------------------------------------------
alter table public.profiles add column if not exists is_admin boolean not null default false;

create or replace function public.protect_is_admin()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.is_admin is distinct from old.is_admin and auth.role() is distinct from null then
    new.is_admin := old.is_admin;
  end if;
  return new;
end;
$$;

drop trigger if exists on_profiles_protect_admin on public.profiles;
create trigger on_profiles_protect_admin
  before update on public.profiles
  for each row execute procedure public.protect_is_admin();

-- Garandeert dat er ooit maar 1 admin-account in de HELE app kan bestaan
-- (de eigenaar van het platform) — dit is een "partial unique index": alle
-- rijen met is_admin = true delen dezelfde geïndexeerde waarde (true), dus
-- Postgres laat er nooit meer dan 1 tegelijk toe. Een 2de poging (via
-- INSERT of UPDATE) faalt met een duidelijke fout, geverifieerd met een
-- echte Postgres-test.
create unique index if not exists only_one_admin_allowed on public.profiles (is_admin) where is_admin = true;

-- Om jezelf admin te maken: ga naar SQL Editor en run (met je eigen e-mail):
--   update public.profiles set is_admin = true
--   where id = (select id from auth.users where email = 'jouw-email@example.com');

-- ---------------------------------------------------------
-- 1c. Alle gebruikers opvragen — ENKEL bruikbaar door een admin.
--
-- Belangrijk: de controle "ben je wel admin?" gebeurt HIER, binnen de
-- functie zelf (security definer) — niet enkel in de app-code. Zelfs als
-- iemand deze functie rechtstreeks via de API zou aanroepen zonder de
-- normale app te gebruiken, faalt dit gewoon als hun profiel geen
-- is_admin = true heeft. E-mailadressen liggen normaal nergens toegankelijk
-- voor gewone gebruikers (auth.users is geen publieke tabel) — deze functie
-- is de enige, bewust beperkte uitzondering.
-- ---------------------------------------------------------
create or replace function public.admin_list_users()
returns table (id uuid, name text, email text, created_at timestamptz, is_admin boolean, event_count bigint)
language plpgsql
security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.is_admin = true) then
    raise exception 'Niet toegestaan: enkel een admin mag de gebruikerslijst opvragen.';
  end if;
  return query
    select p.id, p.name, u.email, p.created_at, p.is_admin,
           (select count(*) from public.events e where e.owner_id = p.id) as event_count
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;

drop policy if exists "Gebruikers kunnen enkel hun eigen profiel aanmaken" on public.profiles;
create policy "Gebruikers kunnen enkel hun eigen profiel aanmaken"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Automatisch een profiel-rij aanmaken zodra iemand registreert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Gast-accounts (anonieme login) hebben geen e-mailadres, vandaar de extra fallback op 'Gast'.
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), 'Gast'));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------
-- 2. EVENTS
-- ---------------------------------------------------------
create table if not exists public.events (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references auth.users(id) on delete cascade,
  title          text not null,
  place          text,
  event_datetime timestamptz,
  description    text,
  slug           text not null,
  code           text not null unique,
  created_at     timestamptz not null default now()
);

alter table public.events enable row level security;

-- Nodig zodat de publieke uitnodigingslink (op code) werkt zonder login.
-- Let op: dit betekent dat de "code" de eigenlijke beveiliging is (net als het origineel).
-- Zorg dat de app altijd filtert op owner_id of code, nooit een ongefilterde select doet.
drop policy if exists "Events zijn leesbaar via hun link of door de eigenaar" on public.events;
create policy "Events zijn leesbaar via hun link of door de eigenaar"
  on public.events for select
  using (true);

drop policy if exists "Enkel de eigenaar kan een event aanmaken" on public.events;
create policy "Enkel de eigenaar kan een event aanmaken"
  on public.events for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Enkel de eigenaar kan zijn event verwijderen" on public.events;
create policy "Enkel de eigenaar kan zijn event verwijderen"
  on public.events for delete
  using (auth.uid() = owner_id);

-- ---------------------------------------------------------
-- 2b. EVENT COLLABORATORS (mede-organisators)
-- ---------------------------------------------------------
create table if not exists public.event_collaborators (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

alter table public.event_collaborators enable row level security;

drop policy if exists "Eigenaar en de mede-organisator zelf kunnen dit zien" on public.event_collaborators;
create policy "Eigenaar en de mede-organisator zelf kunnen dit zien"
  on public.event_collaborators for select
  using (
    auth.uid() = user_id
    or exists (select 1 from public.events where events.id = event_id and events.owner_id = auth.uid())
  );

drop policy if exists "Enkel de eigenaar kan een mede-organisator toevoegen" on public.event_collaborators;
create policy "Enkel de eigenaar kan een mede-organisator toevoegen"
  on public.event_collaborators for insert
  with check (exists (select 1 from public.events where events.id = event_id and events.owner_id = auth.uid()));

drop policy if exists "Eigenaar kan verwijderen, of de mede-organisator zichzelf" on public.event_collaborators;
create policy "Eigenaar kan verwijderen, of de mede-organisator zichzelf"
  on public.event_collaborators for delete
  using (
    auth.uid() = user_id
    or exists (select 1 from public.events where events.id = event_id and events.owner_id = auth.uid())
  );

-- Zoekt een gebruiker op via e-mailadres, enkel om als mede-organisator toe
-- te voegen. Geeft NOOIT het e-mailadres zelf terug — enkel id + naam — dus
-- dit lekt geen e-mailadressen, wel bevestigt het of een account bestaat.
create or replace function public.find_user_by_email(lookup_email text)
returns table (id uuid, name text)
language plpgsql
security definer set search_path = public
as $$
begin
  return query
    select p.id, p.name
    from public.profiles p
    join auth.users u on u.id = p.id
    where lower(u.email) = lower(lookup_email)
    limit 1;
end;
$$;

revoke all on function public.find_user_by_email(text) from public;
grant execute on function public.find_user_by_email(text) to authenticated;

-- Nu event_collaborators bestaat, kan deze policy er veilig naar verwijzen.
-- (Moet ná de tabel hierboven staan, anders bestaat de tabel nog niet.)
drop policy if exists "Eigenaar en mede-organisators kunnen het event bewerken" on public.events;
create policy "Eigenaar en mede-organisators kunnen het event bewerken"
  on public.events for update
  using (
    auth.uid() = owner_id
    or exists (
      select 1 from public.event_collaborators
      where event_collaborators.event_id = events.id
        and event_collaborators.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------
-- 3. ATTENDEES (aanwezigheden / RSVP's)
-- ---------------------------------------------------------
create table if not exists public.attendees (
  id              uuid primary key default gen_random_uuid(),
  event_id        uuid not null references public.events(id) on delete cascade,
  name            text not null,
  status          text not null check (status in ('aanwezig','kan_niet','in_afwachting')),
  opmerking       text,
  -- Aantal personen die deze gast vertegenwoordigt (zichzelf inbegrepen) —
  -- bv. een gezin dat samen 1x reageert. Enkel relevant bij status 'aanwezig'.
  guest_count     integer not null default 1 check (guest_count >= 1 and guest_count <= 50),
  -- Optioneel e-mailadres van de gast — NIET geverifieerd (geen bevestigingsmail,
  -- dat vraagt een e-maildienst zoals Resend, zie de herinneringen-feature later).
  email           text,
  -- Geheime, niet-raadbare token: hiermee kan een gast later zijn EIGEN
  -- antwoord terugvinden en wijzigen, zonder dat we namen moeten matchen
  -- (en zonder dat we ooit de volledige gastenlijst aan bezoekers tonen).
  edit_token      uuid not null default gen_random_uuid() unique,
  previous_status text,        -- wat de status was vóór de laatste wijziging (null als nooit gewijzigd)
  updated_at      timestamptz, -- wanneer het antwoord voor het laatst gewijzigd werd (null als nooit gewijzigd)
  created_at      timestamptz not null default now()
);

alter table public.attendees enable row level security;

-- Voor wie het schema al eerder (gedeeltelijk) uitvoerde vóór deze update:
-- dit voegt de ontbrekende kolommen alsnog toe zonder iets te breken.
alter table public.attendees add column if not exists edit_token uuid not null default gen_random_uuid() unique;
alter table public.attendees add column if not exists previous_status text;
alter table public.attendees add column if not exists guest_count integer not null default 1;
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'attendees_guest_count_check'
  ) then
    alter table public.attendees add constraint attendees_guest_count_check check (guest_count >= 1 and guest_count <= 50);
  end if;
end $$;
alter table public.attendees add column if not exists email text;
alter table public.attendees add column if not exists updated_at timestamptz;

-- Gasten hebben geen account nodig om te reageren op een uitnodiging.
drop policy if exists "Iedereen met de link kan een aanwezigheid toevoegen" on public.attendees;
create policy "Iedereen met de link kan een aanwezigheid toevoegen"
  on public.attendees for insert
  with check (true);

-- Een gast mag zijn EIGEN rij wijzigen — de app filtert hiervoor altijd op
-- zijn geheime edit_token, dus dit werkt hetzelfde als het event-code-principe
-- hierboven: de token zelf is de beveiliging.
drop policy if exists "Een gast kan zijn eigen aanwezigheid wijzigen via zijn edit-token" on public.attendees;
create policy "Een gast kan zijn eigen aanwezigheid wijzigen via zijn edit-token"
  on public.attendees for update
  using (true)
  with check (true);

-- Enkel de organisator mag de lijst van aanwezigen inzien.
drop policy if exists "Eigenaar en mede-organisators zien de aanwezigen" on public.attendees;
create policy "Eigenaar en mede-organisators zien de aanwezigen"
  on public.attendees for select
  using (
    exists (
      select 1 from public.events
      where events.id = attendees.event_id
        and (
          events.owner_id = auth.uid()
          or exists (
            select 1 from public.event_collaborators
            where event_collaborators.event_id = events.id
              and event_collaborators.user_id = auth.uid()
          )
        )
    )
  );

drop policy if exists "Eigenaar en mede-organisators kunnen aanwezigen verwijderen" on public.attendees;
create policy "Eigenaar en mede-organisators kunnen aanwezigen verwijderen"
  on public.attendees for delete
  using (
    exists (
      select 1 from public.events
      where events.id = attendees.event_id
        and (
          events.owner_id = auth.uid()
          or exists (
            select 1 from public.event_collaborators
            where event_collaborators.event_id = events.id
              and event_collaborators.user_id = auth.uid()
          )
        )
    )
  );

alter table public.attendees add column if not exists host_note text;

-- De organisator (of een mede-organisator) mag een attendee-rij bewerken —
-- bv. om een typfout recht te zetten of een privé-notitie toe te voegen
-- ("zit aan tafel 4"). De trigger hieronder zorgt dat dit nooit per ongeluk
-- als een "gewijzigd antwoord" bij de gast getoond wordt, tenzij de status
-- zelf ook echt verandert.
drop policy if exists "Eigenaar en mede-organisators kunnen een aanwezige bewerken" on public.attendees;
create policy "Eigenaar en mede-organisators kunnen een aanwezige bewerken"
  on public.attendees for update
  using (
    exists (
      select 1 from public.events
      where events.id = attendees.event_id
        and (
          events.owner_id = auth.uid()
          or exists (
            select 1 from public.event_collaborators
            where event_collaborators.event_id = events.id
              and event_collaborators.user_id = auth.uid()
          )
        )
    )
  );

-- Houdt automatisch bij wat de vorige status was + wanneer er gewijzigd werd —
-- enkel als de STATUS zelf verandert. Een host die enkel een notitie toevoegt
-- (host_note) mag de "gewijzigd op"-tijdlijn van de gast niet aanpassen.
create or replace function public.track_attendee_status_change()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    new.previous_status := old.status;
    new.updated_at := now();
  end if;
  -- Deze velden mogen nooit overschreven worden, door niemand.
  new.event_id := old.event_id;
  new.created_at := old.created_at;
  new.edit_token := old.edit_token;
  return new;
end;
$$;

drop trigger if exists on_attendee_status_update on public.attendees;
create trigger on_attendee_status_update
  before update on public.attendees
  for each row execute procedure public.track_attendee_status_change();

-- ---------------------------------------------------------
-- 4. CONTACT MESSAGES  (van het contactformulier)
-- ---------------------------------------------------------
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  message    text not null,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

-- Iedereen (ook niet-ingelogde bezoekers) mag een bericht versturen.
-- Enkel een admin (zie is_admin hierboven) kan ze terug uitlezen via de app;
-- verder kan enkel jijzelf via het Supabase-dashboard (Table Editor).
drop policy if exists "Iedereen kan een contactbericht versturen" on public.messages;
create policy "Iedereen kan een contactbericht versturen"
  on public.messages for insert
  with check (true);

drop policy if exists "Enkel een admin kan contactberichten lezen" on public.messages;
create policy "Enkel een admin kan contactberichten lezen"
  on public.messages for select
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.is_admin = true));

-- ---------------------------------------------------------
-- 4b. FEEDBACK (van het feedback-knopje, testfase)
-- ---------------------------------------------------------
create table if not exists public.feedback (
  id         uuid primary key default gen_random_uuid(),
  message    text not null,
  email      text,
  page       text,
  user_id    uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

-- Iedereen (ook niet-ingelogde bezoekers) mag feedback achterlaten.
-- Enkel een admin kan ze terug uitlezen via de app.
drop policy if exists "Iedereen kan feedback achterlaten" on public.feedback;
create policy "Iedereen kan feedback achterlaten"
  on public.feedback for insert
  with check (true);

drop policy if exists "Enkel een admin kan feedback lezen" on public.feedback;
create policy "Enkel een admin kan feedback lezen"
  on public.feedback for select
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.is_admin = true));

-- Laat een admin ook de aanwezigen van EENDER WELK evenement inzien
-- (nodig voor het insight-dashboard/troubleshooting), naast de bestaande
-- eigenaar/mede-organisator-toegang.
drop policy if exists "Een admin kan alle aanwezigen zien" on public.attendees;
create policy "Een admin kan alle aanwezigen zien"
  on public.attendees for select
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.is_admin = true));

-- ---------------------------------------------------------
-- 6. Veiligheidshardening: lengte-limieten op tekstvelden
--
-- Zonder dit zou iemand (ook een niet-ingelogde bezoeker, via de publieke
-- insert-policies) in principe enorme hoeveelheden tekst kunnen posten in
-- eender welk veld — dat kost opslagruimte en kan de databank vertragen.
-- Deze limieten zijn ruim genoeg voor normaal gebruik, maar sluiten misbruik
-- uit. Veilig om te herhalen: elke constraint wordt enkel toegevoegd als
-- hij nog niet bestaat.
-- ---------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_title_len') then
    alter table public.events add constraint events_title_len check (char_length(title) <= 200);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_place_len') then
    alter table public.events add constraint events_place_len check (place is null or char_length(place) <= 300);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_description_len') then
    alter table public.events add constraint events_description_len check (description is null or char_length(description) <= 5000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'attendees_name_len') then
    alter table public.attendees add constraint attendees_name_len check (char_length(name) <= 200);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'attendees_opmerking_len') then
    alter table public.attendees add constraint attendees_opmerking_len check (opmerking is null or char_length(opmerking) <= 2000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'attendees_email_len') then
    alter table public.attendees add constraint attendees_email_len check (email is null or char_length(email) <= 320);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'attendees_host_note_len') then
    alter table public.attendees add constraint attendees_host_note_len check (host_note is null or char_length(host_note) <= 1000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'messages_name_len') then
    alter table public.messages add constraint messages_name_len check (char_length(name) <= 200);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'messages_email_len') then
    alter table public.messages add constraint messages_email_len check (char_length(email) <= 320);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'messages_message_len') then
    alter table public.messages add constraint messages_message_len check (char_length(message) <= 5000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'feedback_message_len') then
    alter table public.feedback add constraint feedback_message_len check (char_length(message) <= 5000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'feedback_email_len') then
    alter table public.feedback add constraint feedback_email_len check (email is null or char_length(email) <= 320);
  end if;
end $$;

-- ---------------------------------------------------------
-- 7. Handige indexen
-- ---------------------------------------------------------
create index if not exists idx_events_owner on public.events(owner_id);
create index if not exists idx_events_code on public.events(code);
create index if not exists idx_attendees_event on public.attendees(event_id);
create index if not exists idx_collaborators_event on public.event_collaborators(event_id);
create index if not exists idx_collaborators_user on public.event_collaborators(user_id);
