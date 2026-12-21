create schema if not exists apex;
revoke all on schema apex from public, anon, authenticated;
create table apex.drivers (
 id uuid primary key references auth.users on delete cascade,
 handle text unique not null check(handle ~ '^[a-z0-9_]{3,20}$')
);
create function apex.register_driver() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_app_meta_data ? 'driver' then
   insert into apex.drivers values(new.id, new.raw_app_meta_data->>'driver');
 end if;
 return new;
end $$;
create trigger register_driver after insert on auth.users for each row execute function apex.register_driver();

create table apex.signups (bucket text primary key, attempts int, expires timestamptz);
create function public.allow_signup(client_key text) returns boolean language plpgsql security definer set search_path='' as $$
declare n int;
begin
 delete from apex.signups where expires < now();
 insert into apex.signups values(client_key,1,now()+interval '1 hour')
 on conflict(bucket) do update set attempts=apex.signups.attempts+1 returning attempts into n;
 return n<=6;
end $$;
revoke all on function public.allow_signup(text) from public,anon,authenticated;
grant execute on function public.allow_signup(text) to service_role;

create table apex.times (
 driver uuid references apex.drivers on delete cascade, circuit text, week date,
 car text not null, ms integer not null, recorded timestamptz default now(),
 primary key(driver,circuit,week)
);
create function public.post_lap(track text, vehicle text, elapsed integer) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if track is null or track not in ('spa','monza','nordschleife') or elapsed is null or elapsed>3600000
 or elapsed < (case track when 'spa' then 85000 when 'monza' then 65000 else 260000 end)
 or vehicle is null or vehicle not in ('audi','gtr','mustang','gr','mp650','sls','bentley','gt911','r8evo','z4','solis','valen','arden','redline','porsche','amg','huracan','mclaren','corvette','bmw','ferrari','audi24h','gtr24h','mustang24h','bentley24h','mp65024h','sls24h','huracan24h','porsche24h','bmw24h')
 then raise exception 'Invalid lap'; end if;
 insert into apex.times(driver,circuit,week,car,ms)
 values(auth.uid(),track,date_trunc('week',now() at time zone 'UTC')::date,vehicle,elapsed)
 on conflict(driver,circuit,week) do update set ms=excluded.ms,car=excluded.car,recorded=now()
 where excluded.ms<apex.times.ms;
 return found;
end $$;
revoke all on function public.post_lap(text,text,integer) from public,anon;
grant execute on function public.post_lap(text,text,integer) to authenticated;

create function public.standings(track text, weekly boolean)
returns table(pos bigint,handle text,car text,ms int,mine boolean)
language sql stable security definer set search_path='' as $$
 with best as (
 select distinct on (t.driver) t.driver,t.car,t.ms,t.recorded
 from apex.times t where t.circuit=track and (not weekly or t.week=date_trunc('week',now() at time zone 'UTC')::date)
 order by t.driver,t.ms,t.recorded
 ), ranked as (
 select row_number() over(order by b.ms,b.recorded,d.handle) as pos,d.handle,b.car,b.ms,d.id=(select auth.uid()) as mine
 from best b join apex.drivers d on d.id=b.driver
 )
 select * from ranked where pos<=100 or mine order by pos;
$$;
grant execute on function public.standings(text,boolean) to anon,authenticated;