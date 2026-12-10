-- party_state guarda el estado completo de la campaña. Nada del código lo lee: fetchPartyView
-- (src/lib/supabase.js) no tiene llamadas. Con la política "todos pueden leer" (roles=public,
-- qual=true), cualquiera con la clave pública podía leerla. Aplicada en producción el 10/12/2026.
-- Los datos no se tocan.
drop policy if exists "todos pueden leer" on public.party_state;
revoke select on public.party_state from anon;
