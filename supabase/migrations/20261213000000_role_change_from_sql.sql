-- Permite cambiar roles desde el SQL Editor / CLI (sin sesión de usuario).
-- Antes, is_admin() era falso sin sesión y el trigger bloqueaba incluso al dueño
-- del proyecto, así que no había forma de crear el primer administrador.
-- Las peticiones que llegan por la API con rol anon o authenticated siguen
-- necesitando ser admin para cambiar un rol.
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') in ('anon', 'authenticated')
     and not public.is_admin() then
    raise exception 'No autorizado para cambiar el rol';
  end if;
  new.email := old.email;
  return new;
end $$;
