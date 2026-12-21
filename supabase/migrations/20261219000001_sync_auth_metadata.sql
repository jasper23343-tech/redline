drop trigger register_driver on auth.users;
create or replace function apex.register_driver() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_app_meta_data ? 'driver' then
   insert into apex.drivers values(new.id, new.raw_app_meta_data->>'driver') on conflict(id) do nothing;
 end if;
 return new;
end $$;
create trigger register_driver after insert or update of raw_app_meta_data on auth.users for each row execute function apex.register_driver();