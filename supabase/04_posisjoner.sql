-- v3: Del posisjon med laget ved trykk. Kjøres etter 03_jaktlag.sql.
-- Trygt å kjøre på nytt.

create table if not exists posisjoner (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  noyaktighet real, -- meter, fra GPS
  delt timestamptz not null default now()
);

-- Tidspunktet settes av serveren, så det ikke kan forfalskes fra appen.
create or replace function sett_delt_tidspunkt() returns trigger
language plpgsql as $$
begin
  new.delt := now();
  return new;
end;
$$;

drop trigger if exists posisjoner_delt on posisjoner;
create trigger posisjoner_delt before insert or update on posisjoner
  for each row execute function sett_delt_tidspunkt();

alter table posisjoner enable row level security;

drop policy if exists "Les egen posisjon og lagets" on posisjoner;
drop policy if exists "Del egen posisjon" on posisjoner;
drop policy if exists "Oppdater egen posisjon" on posisjoner;
drop policy if exists "Slett egen posisjon" on posisjoner;

create policy "Les egen posisjon og lagets"
  on posisjoner for select to authenticated
  using ((select auth.uid()) = user_id or er_lagkamerat(user_id));

-- Bare den som er med i et lag, kan dele.
create policy "Del egen posisjon"
  on posisjoner for insert to authenticated
  with check ((select auth.uid()) = user_id and (select mitt_lag()) is not null);

create policy "Oppdater egen posisjon"
  on posisjoner for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and (select mitt_lag()) is not null);

create policy "Slett egen posisjon"
  on posisjoner for delete to authenticated
  using ((select auth.uid()) = user_id);

-- forlat_lag fra 03 utvidet: posisjonen slettes også.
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
  delete from posisjoner where user_id = auth.uid();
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

revoke execute on function forlat_lag() from public, anon;
grant execute on function forlat_lag() to authenticated;
