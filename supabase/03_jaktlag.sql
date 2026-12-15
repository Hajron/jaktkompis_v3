-- v3: Jaktlag med invitasjonskode og samtykke, og deling av logginnlegg med laget.
-- Kjøres i Supabase → SQL Editor i v3-prosjektet, etter 01_logg.sql.
-- Trygt å kjøre på nytt: de nye tabellene slettes og lages på nytt (logg beholdes).

-- ---------------------------------------------------------------------------
-- Tabeller
-- ---------------------------------------------------------------------------

drop table if exists invitasjoner cascade;
drop table if exists lagmedlemmer cascade;
drop table if exists jaktlag cascade;
drop table if exists profiler cascade;

-- Navnet som vises for laget. Én rad per bruker.
create table profiler (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  navn text not null check (char_length(trim(navn)) between 2 and 50),
  oppdatert timestamptz not null default now()
);

create table jaktlag (
  id uuid primary key default gen_random_uuid(),
  navn text not null check (char_length(trim(navn)) between 2 and 50),
  opprettet_av uuid references auth.users on delete set null,
  opprettet timestamptz not null default now()
);

-- user_id er unik: en bruker kan bare være med i ett lag om gangen.
create table lagmedlemmer (
  jaktlag_id uuid not null references jaktlag on delete cascade,
  user_id uuid not null unique references auth.users on delete cascade,
  rolle text not null check (rolle in ('leder', 'medlem')),
  samtykke_gitt timestamptz not null, -- når brukeren godtok datadelingen
  primary key (jaktlag_id, user_id)
);

-- Egen tabell, så bare lederen kan lese koden. Medlemmer ser laget, ikke koden.
create table invitasjoner (
  jaktlag_id uuid primary key references jaktlag on delete cascade,
  kode text not null unique,
  opprettet timestamptz not null default now()
);

-- Deling av logginnlegg. Standard er privat.
alter table logg add column if not exists delt_med_lag boolean not null default false;

-- ---------------------------------------------------------------------------
-- Hjelpefunksjoner for RLS
-- ---------------------------------------------------------------------------
-- En regel på lagmedlemmer som slår opp i lagmedlemmer gir evig løkke.
-- «security definer» kjører funksjonen med eierens rettigheter, uten RLS, og
-- funksjonene returnerer bare noe om den innloggede brukeren selv.

create or replace function mitt_lag() returns uuid
language sql stable security definer set search_path = public as $$
  select jaktlag_id from lagmedlemmer where user_id = auth.uid()
$$;

create or replace function er_leder() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from lagmedlemmer where user_id = auth.uid() and rolle = 'leder'
  )
$$;

-- Er brukeren med i samme lag som meg akkurat nå?
create or replace function er_lagkamerat(annen uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from lagmedlemmer
    where user_id = annen
      and jaktlag_id = (select jaktlag_id from lagmedlemmer where user_id = auth.uid())
  )
$$;

-- 6 tegn, uten tegn som kan forveksles (ikke O/0 eller I/1).
create or replace function lag_kode() returns text
language sql volatile set search_path = public as $$
  select string_agg(substr(t.tegn, 1 + floor(random() * length(t.tegn))::int, 1), '')
  from generate_series(1, 6), (select 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'::text as tegn) t
$$;

create or replace function ny_unik_kode() returns text
language plpgsql volatile set search_path = public as $$
declare
  v_kode text;
begin
  loop
    v_kode := lag_kode();
    exit when not exists (select 1 from invitasjoner where kode = v_kode);
  end loop;
  return v_kode;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS-regler
-- ---------------------------------------------------------------------------

alter table profiler enable row level security;
alter table jaktlag enable row level security;
alter table lagmedlemmer enable row level security;
alter table invitasjoner enable row level security;

create policy "Les egen profil og profilene i laget"
  on profiler for select to authenticated
  using ((select auth.uid()) = user_id or er_lagkamerat(user_id));

create policy "Opprett egen profil"
  on profiler for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Endre egen profil"
  on profiler for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Medlemmer kan lese laget sitt"
  on jaktlag for select to authenticated
  using (id = (select mitt_lag()));

create policy "Lederen kan endre navnet på laget"
  on jaktlag for update to authenticated
  using (id = (select mitt_lag()) and (select er_leder()))
  with check (id = (select mitt_lag()));

create policy "Medlemmer kan se hvem som er med i laget"
  on lagmedlemmer for select to authenticated
  using (jaktlag_id = (select mitt_lag()));

create policy "Bare lederen kan lese invitasjonskoden"
  on invitasjoner for select to authenticated
  using (jaktlag_id = (select mitt_lag()) and (select er_leder()));

-- Opprette lag, bli med og forlate skjer bare gjennom funksjonene under,
-- så det finnes ingen insert- eller delete-regler for disse tabellene.

-- Logg: eier leser alt sitt. Laget leser bare innlegg eieren har delt, og bare
-- mens eieren fortsatt er med i laget. Endre og slette er fortsatt bare for eier.
drop policy if exists "Eier kan lese egne logginnlegg" on logg;
drop policy if exists "Eier og laget kan lese logginnlegg" on logg;

create policy "Eier og laget kan lese logginnlegg"
  on logg for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (delt_med_lag and er_lagkamerat(user_id))
  );

-- ---------------------------------------------------------------------------
-- Funksjoner appen kaller (supabase.rpc)
-- ---------------------------------------------------------------------------
-- «Bli med» må være en funksjon: den som ikke er med ennå, får ikke lese
-- invitasjoner eller jaktlag på grunn av RLS. Funksjonen sjekker koden for dem.
-- Feilmeldingene er på norsk og vises direkte i appen.

create or replace function opprett_lag(lagnavn text, samtykke boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_lag uuid;
begin
  if auth.uid() is null then
    raise exception 'Du må være logget inn.';
  end if;
  if samtykke is not true then
    raise exception 'Du må godta at navnet ditt og innlegg du deler vises for laget.';
  end if;
  if not exists (select 1 from profiler where user_id = auth.uid()) then
    raise exception 'Legg inn navnet ditt før du oppretter et lag.';
  end if;
  if exists (select 1 from lagmedlemmer where user_id = auth.uid()) then
    raise exception 'Du er allerede med i et jaktlag.';
  end if;
  if char_length(trim(coalesce(lagnavn, ''))) not between 2 and 50 then
    raise exception 'Navnet på laget må være mellom 2 og 50 tegn.';
  end if;

  insert into jaktlag (navn, opprettet_av) values (trim(lagnavn), auth.uid())
    returning id into v_lag;
  insert into lagmedlemmer (jaktlag_id, user_id, rolle, samtykke_gitt)
    values (v_lag, auth.uid(), 'leder', now());
  insert into invitasjoner (jaktlag_id, kode) values (v_lag, ny_unik_kode());
  return v_lag;
end;
$$;

create or replace function bli_med_i_lag(invitasjonskode text, samtykke boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_lag uuid;
begin
  if auth.uid() is null then
    raise exception 'Du må være logget inn.';
  end if;
  if samtykke is not true then
    raise exception 'Du må godta at navnet ditt og innlegg du deler vises for laget.';
  end if;
  if not exists (select 1 from profiler where user_id = auth.uid()) then
    raise exception 'Legg inn navnet ditt før du blir med i et lag.';
  end if;
  if exists (select 1 from lagmedlemmer where user_id = auth.uid()) then
    raise exception 'Du er allerede med i et jaktlag.';
  end if;

  select jaktlag_id into v_lag
  from invitasjoner
  where kode = upper(trim(coalesce(invitasjonskode, '')));

  if v_lag is null then
    raise exception 'Fant ikke noe jaktlag med den koden. Sjekk koden og prøv igjen.';
  end if;

  insert into lagmedlemmer (jaktlag_id, user_id, rolle, samtykke_gitt)
    values (v_lag, auth.uid(), 'medlem', now());
  return v_lag;
end;
$$;

-- Lederen kan lage ny kode, f.eks. hvis den gamle er spredt til feil folk.
create or replace function ny_invitasjonskode() returns text
language plpgsql security definer set search_path = public as $$
declare
  v_kode text;
begin
  if not er_leder() then
    raise exception 'Bare lederen kan lage ny invitasjonskode.';
  end if;
  v_kode := ny_unik_kode();
  update invitasjoner set kode = v_kode, opprettet = now() where jaktlag_id = mitt_lag();
  return v_kode;
end;
$$;

-- Forlat laget. Delte innlegg blir private igjen. Går lederen, blir den som har
-- vært lengst med ny leder. Er det ingen igjen, slettes laget.
create or replace function forlat_lag() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_lag uuid;
  v_rolle text;
  v_neste uuid;
begin
  select jaktlag_id, rolle into v_lag, v_rolle
  from lagmedlemmer where user_id = auth.uid();

  if v_lag is null then
    return;
  end if;

  update logg set delt_med_lag = false where user_id = auth.uid();
  delete from lagmedlemmer where user_id = auth.uid();

  if v_rolle = 'leder' then
    select user_id into v_neste
    from lagmedlemmer where jaktlag_id = v_lag
    order by samtykke_gitt
    limit 1;

    if v_neste is null then
      delete from jaktlag where id = v_lag;
    else
      update lagmedlemmer set rolle = 'leder' where user_id = v_neste;
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tilgang: bare innloggede brukere kan kalle funksjonene
-- ---------------------------------------------------------------------------

revoke execute on function mitt_lag(), er_leder(), er_lagkamerat(uuid), lag_kode(), ny_unik_kode(),
  opprett_lag(text, boolean), bli_med_i_lag(text, boolean), ny_invitasjonskode(), forlat_lag()
  from public, anon;

grant execute on function mitt_lag(), er_leder(), er_lagkamerat(uuid),
  opprett_lag(text, boolean), bli_med_i_lag(text, boolean), ny_invitasjonskode(), forlat_lag()
  to authenticated;

-- Raske oppslag i RLS-reglene
create index if not exists logg_delt_idx on logg (user_id) where delt_med_lag;
