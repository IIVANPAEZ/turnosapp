-- =============================================================================
-- Nombre de usuario para ingresar (además del email).
--
-- * Opcional y único (sin distinguir mayúsculas: se guarda en minúsculas).
--   3 a 30 caracteres: letras minúsculas, números, punto y guion bajo.
-- * Se elige al crear la cuenta (va en los metadatos del signUp) o después, en Configuración.
-- * Para ingresar con el usuario, el servidor de la app busca el email con la clave secreta
--   (nunca se expone a los navegadores): acá no hay ninguna función que devuelva emails.
-- =============================================================================

alter table public.profiles
  add column username text
  constraint profiles_username_format check (username ~ '^[a-z0-9._]{3,30}$');

create unique index profiles_username_unique on public.profiles (username);

grant update (username) on public.profiles to authenticated;

-- ¿Está libre este usuario? (al crear la cuenta todavía no hay sesión; RLS oculta los perfiles ajenos)
create function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles where username = lower(btrim(p_username)));
$$;
revoke execute on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

-- Perfil automático al registrarse: ahora también el usuario (si es válido; si no, queda vacío).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text := lower(btrim(new.raw_user_meta_data ->> 'username'));
begin
  insert into public.profiles (id, full_name, phone, username)
  values (
    new.id,
    left(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 80),
    left(nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''), 30),
    case when v_username ~ '^[a-z0-9._]{3,30}$' then v_username end
  );
  return new;
end;
$$;
