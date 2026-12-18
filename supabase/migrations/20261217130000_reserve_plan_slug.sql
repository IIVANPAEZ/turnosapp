-- =============================================================================
-- /plan (elegir plan, prueba vencida) es una ruta de la app: ningún negocio puede usar
-- "plan" ni "planes" como slug (si no, su página de reservas quedaría tapada).
-- Igual que RESERVED_SLUGS en frontend/src/lib/business/slug.ts.
-- =============================================================================

create or replace function private.is_valid_slug(p_slug text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'
     and p_slug !~ '--'
     and p_slug <> all (array[
       'admin', 'api', 'app', 'auth', 'ayuda', 'actualizar-clave', 'assets',
       'configuracion', 'cuenta', 'dashboard', 'login', 'logout', 'onboarding',
       'perfil', 'plan', 'planes', 'precios', 'privacidad', 'public', 'recuperar', 'registro',
       'reservar', 'soporte', 'static', 'terminos', 'turnos', 'www'
     ]);
$$;
