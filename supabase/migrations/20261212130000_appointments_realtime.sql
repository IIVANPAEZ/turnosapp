-- =============================================================================
-- Panel en vivo: los cambios en los turnos se avisan por Supabase Realtime, para
-- que Inicio y Agenda se actualicen solos (reserva online, el cliente confirma,
-- cambia o cancela desde "Mi turno", o alguien del equipo carga un turno).
-- Realtime respeta RLS: cada usuario recibe solo los turnos de su negocio.
-- =============================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'appointments'
  ) then
    alter publication supabase_realtime add table public.appointments;
  end if;
end $$;
