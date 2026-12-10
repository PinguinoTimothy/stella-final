-- Endurecimiento de permisos (fase 2 de la auditoría).
-- Aplicada sobre el proyecto cummutyqxwalqeiahgtp. Se divide en dos fases:
--
--   FASE A (sin efecto para los jugadores): privilegios de anon y políticas del administrador.
--   FASE B (requiere el build nuevo desplegado): columnas públicas de items.
--     La vista de jugador antigua hace select=* sobre items; con la FASE B aplicada, esa
--     petición falla. Aplicar la FASE B solo después de desplegar el commit que añade
--     VIEWER_ITEM_COLUMNS (src/lib/viewer.js).

-- ============================================================
-- FASE A
-- ============================================================

-- 1. anon no necesita estos privilegios. EXECUTE se revoca también de PUBLIC, que es el que
--    lo concede por defecto; si no, anon lo sigue heredando.
revoke truncate, references, trigger on public.party_state, public.admin_state from anon;
revoke execute on function public.dm_set_pin(text) from public, anon;
grant execute on function public.dm_set_pin(text) to authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 2. El administrador se decide por is_admin() (UUID en app_admins), igual que el resto de tablas.
--    Antes estas políticas comparaban el email del token. Comprobado: el UUID del administrador está en app_admins.
drop policy if exists "admin lee" on public.admin_state;
drop policy if exists "admin inserta" on public.admin_state;
drop policy if exists "admin edita" on public.admin_state;
drop policy if exists "solo admin inserta" on public.party_state;
drop policy if exists "solo admin edita" on public.party_state;

create policy "admin lee" on public.admin_state for select to authenticated
  using (public.is_admin());
create policy "admin inserta" on public.admin_state for insert to authenticated
  with check (public.is_admin());
create policy "admin edita" on public.admin_state for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "solo admin inserta" on public.party_state for insert to authenticated
  with check (public.is_admin());
create policy "solo admin edita" on public.party_state for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- FASE B (aplicada después del despliegue del build con VIEWER_ITEM_COLUMNS)
-- ============================================================

-- anon ya no lee la tabla items: solo estas columnas (sin notes ni extra).
revoke select on public.items from anon;
grant select (id, position, owner, name, kind, qty, equipped, slot, charges, max_charges,
              daily, recovery, spell_name, cl, spell_level, catalog_id, price, weight, aura, icl)
  on public.items to anon;
