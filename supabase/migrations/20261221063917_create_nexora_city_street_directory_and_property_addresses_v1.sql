create table if not exists public.city_streets (
  id text primary key,
  label text not null unique,
  street_type text not null check (street_type in ('boulevard','avenue','street','lane','alley')),
  orientation text not null check (orientation in ('horizontal','vertical')),
  sequence_no integer not null,
  block_number integer,
  map_x numeric,
  map_y numeric,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.city_streets (id,label,street_type,orientation,sequence_no,map_x,map_y)
values
 ('main_h_01','Ocean Boulevard','boulevard','horizontal',1,1300,740),
 ('main_h_02','Royal Avenue','avenue','horizontal',2,1300,1170),
 ('main_h_03','Liberty Street','street','horizontal',3,1300,1600),
 ('main_h_04','Sunset Avenue','avenue','horizontal',4,1300,2030),
 ('main_h_05','Victory Avenue','avenue','horizontal',5,1300,2460),
 ('main_v_01','Garden Street','street','vertical',1,630,1600),
 ('main_v_02','Silver Lane','lane','vertical',2,962,1600),
 ('main_v_03','Central Boulevard','boulevard','vertical',3,1294,1600),
 ('main_v_04','Crystal Street','street','vertical',4,1626,1600),
 ('main_v_05','Rose Lane','lane','vertical',5,1958,1600)
on conflict (id) do update set
 label=excluded.label, street_type=excluded.street_type, orientation=excluded.orientation,
 sequence_no=excluded.sequence_no, map_x=excluded.map_x, map_y=excluded.map_y, is_active=true;

insert into public.city_streets (id,label,street_type,orientation,sequence_no,block_number,map_x,map_y)
select
  'alley_' || lpad(n::text,2,'0'),
  'Alley ' || lpad(n::text,2,'0'),
  'alley',
  case when mod(n,2)=1 then 'vertical' else 'horizontal' end,
  n,
  case
    when floor((n-1)/2)::int < 2 then floor((n-1)/2)::int + 1
    else floor((n-1)/2)::int + 2
  end,
  480 + mod(
    case when floor((n-1)/2)::int < 2 then floor((n-1)/2)::int + 1 else floor((n-1)/2)::int + 2 end - 1,
    6
  ) * 332,
  545 + floor((
    case when floor((n-1)/2)::int < 2 then floor((n-1)/2)::int + 1 else floor((n-1)/2)::int + 2 end - 1
  ) / 6) * 430
from generate_series(1,70) as n
on conflict (id) do update set
 label=excluded.label, street_type='alley', orientation=excluded.orientation,
 sequence_no=excluded.sequence_no, block_number=excluded.block_number,
 map_x=excluded.map_x, map_y=excluded.map_y, is_active=true;

alter table public.residential_buildings
  add column if not exists street_id text,
  add column if not exists building_number integer;
alter table public.city_buildings
  add column if not exists street_id text,
  add column if not exists building_number integer;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='residential_buildings_street_id_fkey') then
    alter table public.residential_buildings add constraint residential_buildings_street_id_fkey
      foreign key (street_id) references public.city_streets(id);
  end if;
  if not exists (select 1 from pg_constraint where conname='city_buildings_street_id_fkey') then
    alter table public.city_buildings add constraint city_buildings_street_id_fkey
      foreign key (street_id) references public.city_streets(id);
  end if;
end $$;

with positioned as (
  select id, least(5,greatest(0,floor(map_x / (100.0/6))::int)) as col_no,
    least(5,greatest(0,floor(map_y / (100.0/6))::int)) as row_no, map_x
  from public.residential_buildings
), mapped as (
  select id, case when row_no*6+col_no=2 then 'main_v_03'
    else 'alley_' || lpad(((row_no*6+col_no-case when row_no*6+col_no>2 then 1 else 0 end)*2
      + case when (map_x-col_no*(100.0/6)) < (100.0/12) then 1 else 2 end)::text,2,'0')
    end as street_id from positioned
), numbered as (
  select id,street_id,row_number() over(partition by street_id order by id)::int as building_number from mapped
)
update public.residential_buildings b set street_id=n.street_id,building_number=n.building_number
from numbered n where b.id=n.id;

with positioned as (
  select id, least(5,greatest(0,floor(x / (100.0/6))::int)) as col_no,
    least(5,greatest(0,floor(y / (100.0/6))::int)) as row_no, x
  from public.city_buildings
), mapped as (
  select id, case when row_no*6+col_no=2 then 'main_v_03'
    else 'alley_' || lpad(((row_no*6+col_no-case when row_no*6+col_no>2 then 1 else 0 end)*2
      + case when (x-col_no*(100.0/6)) < (100.0/12) then 1 else 2 end)::text,2,'0')
    end as street_id from positioned
), numbered as (
  select id,street_id,row_number() over(partition by street_id order by id)::int as building_number from mapped
)
update public.city_buildings b set street_id=n.street_id,building_number=n.building_number
from numbered n where b.id=n.id;

create unique index if not exists residential_buildings_street_address_uidx
  on public.residential_buildings(street_id,building_number)
  where street_id is not null and building_number is not null;
create unique index if not exists city_buildings_street_address_uidx
  on public.city_buildings(street_id,building_number)
  where street_id is not null and building_number is not null;

alter table public.city_streets enable row level security;
revoke all on public.city_streets from anon,authenticated;
grant select on public.city_streets to authenticated;
drop policy if exists "Authenticated players can read city street directory" on public.city_streets;
create policy "Authenticated players can read city street directory"
  on public.city_streets for select to authenticated using (true);
