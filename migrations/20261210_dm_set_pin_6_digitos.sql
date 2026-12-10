-- El PIN del DM en producción tiene 6 dígitos. dm_set_pin imponía 4, así que no podía
-- igualar el PIN real. Esta versión exige 6. Solo admin (is_admin()); anon no puede ejecutarla.
create or replace function public.dm_set_pin(new_pin text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $function$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if new_pin !~ '^[0-9]{6}$' then raise exception 'the code must be 6 digits'; end if;
  update public.dm_access
     set pin_hash = extensions.crypt(new_pin, extensions.gen_salt('bf')), fails = 0, locked_until = null
   where id = 1;
end $function$;
