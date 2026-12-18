-- Nota de la visita: qué se hizo en el turno (la escribe el equipo al finalizar o después,
-- desde la ficha del cliente). Distinta de `notes`, que es la nota al agendar ("trae estudios").
--
-- Puede tener datos de salud (consultorios): solo la ve el equipo del negocio (RLS de
-- appointments: miembros) y ninguna función pública (página de reservas, "Mi turno",
-- recordatorios) la devuelve. Editarla: dueño/admin o el profesional del turno (RLS de update).

alter table public.appointments
  add column visit_notes text check (char_length(visit_notes) <= 1000);

comment on column public.appointments.visit_notes is
  'Qué se hizo en la visita (nota interna del equipo). Nunca se expone en funciones públicas.';

grant update (visit_notes) on public.appointments to authenticated;
