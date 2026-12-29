-- A job in Ottawa had its pin in Ivory Coast: coordinates come from the source of
-- the advert and nobody compared them with its country. What lies outside is not
-- kept. The weekly run of scripts/job-scrapers/backfill-geocode.ts then looks the
-- place up within the country.
-- Back: drop the trigger and the two functions. Removed pins do not come back by
-- themselves; the next import or the weekly run sets them.

-- Rough boxes with a margin: this finds the wrong continent, not the wrong street.
create function private.in_country(p_country text, p_latitude double precision, p_longitude double precision)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce((
    select p_latitude between box.south and box.north
      and (p_longitude between box.west and box.east
           -- The Chatham Islands are across the date line.
           or (p_country = 'NZ' and p_longitude < -175))
    from (values
    ('AU', -44.5, -9, 96, 169),
    ('NZ', -53, -29, 165, 180),
    ('CA', 41.5, 84, -141.5, -52),
    ('GB', 49, 61.5, -9, 2.5),
    ('US', 17.5, 72, -180, -64),
    ('IE', 51, 56, -11, -5),
    ('ZA', -47, -22, 16, 38.5),
    ('JP', 20, 46.5, 122, 154.5),
    ('TH', 5, 21, 97, 106),
    ('VN', 8, 24, 102, 118),
    ('ID', -11.5, 6.5, 94.5, 141.5),
    ('PH', 4, 21.5, 116, 127),
    ('KH', 9.5, 15, 102, 108),
    ('KR', 33, 39, 124, 132),
    ('CN', 18, 54, 73, 135.5),
    ('TW', 21.5, 26.5, 118, 122.5),
    ('IN', 6, 36, 68, 98),
    ('LK', 5.5, 10, 79, 82.5),
    ('NP', 26, 31, 80, 88.5),
    ('MX', 14, 33, -119, -86),
    ('CR', 5, 11.5, -87.5, -82),
    ('PE', -18.5, 0.5, -82, -68),
    ('CO', -4.5, 14, -82, -66.5),
    ('AR', -56, -21, -74, -53),
    ('CL', -56.5, -17, -110, -66),
    ('BR', -34, 5.5, -74.5, -28),
    ('ES', 27, 44, -18.5, 4.5),
    ('PT', 29.5, 42.5, -32, -6),
    ('FR', 41, 51.5, -5.5, 10),
    ('DE', 47, 55.5, 5.5, 15.5),
    ('AT', 46, 49.5, 9, 17.5),
    ('CH', 45.5, 48, 5.5, 11),
    ('IT', 35, 47.5, 6, 19),
    ('GR', 34.5, 42, 19, 30),
    ('HR', 42, 47, 13, 20),
    ('CY', 34, 36, 32, 35),
    ('MT', 35.5, 36.5, 14, 15),
    ('NL', 50.5, 54, 3, 7.5),
    ('BE', 49, 52, 2, 6.7),
    ('NO', 57.5, 81.5, -10, 35),
    ('SE', 55, 69.5, 10.5, 24.5),
    ('FI', 59, 70.5, 19, 32),
    ('DK', 54, 58, 7.5, 15.5),
    ('IS', 63, 67, -25, -13),
    ('CZ', 48.5, 51.1, 12, 19),
    ('SK', 47.5, 50, 16.5, 23),
    ('PL', 48.9, 55, 14, 24.5),
    ('BG', 41, 44.5, 22, 29),
    ('TR', 35.5, 42.5, 25.5, 45),
    ('MA', 20.5, 36, -17.5, -0.5),
    ('IL', 29, 33.5, 34, 36),
    ('AE', 22.5, 26.5, 51, 56.5)
    ) as box(country, south, north, west, east)
    where box.country = p_country
  ), true);
$$;
revoke all on function private.in_country(text, double precision, double precision)
  from public, anon, authenticated;

create function private.keep_pin_in_country()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.latitude is null or new.longitude is null
     or private.in_country(new.country, new.latitude, new.longitude) then
    return new;
  end if;
  -- The source sends the same mistake every day; a better pin stays.
  if tg_op = 'UPDATE' and private.in_country(new.country, old.latitude, old.longitude) then
    new.latitude := old.latitude;
    new.longitude := old.longitude;
  else
    new.latitude := null;
    new.longitude := null;
  end if;
  return new;
end;
$$;
revoke all on function private.keep_pin_in_country() from public, anon, authenticated;
-- The name puts it after jobs_derive_fields, which fills in the country.
create trigger jobs_pin_in_country before insert or update on public.jobs
  for each row execute function private.keep_pin_in_country();

-- Only pins that are certainly wrong; the adverts stay as they are.
update public.jobs set latitude = null, longitude = null
where latitude is not null and longitude is not null
  and not private.in_country(country, latitude, longitude);
