-- Tablero privado (tablero.html): solo las cuentas listadas en lectua_admins leen las respuestas.
-- Aplicado en Supabase el 2026-12-19 (migraciones tablero_admin y tablero_admin_privado).

create table if not exists public.lectua_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.lectua_admins enable row level security;   -- sin políticas: nadie la lee desde el sitio
revoke all on public.lectua_admins from anon, authenticated;

-- es_admin vive en un esquema que la API no expone.
create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

create or replace function privado.es_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lectua_admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function privado.es_admin() from public, anon;
grant execute on function privado.es_admin() to authenticated;

-- Lectura de pre-reservas y opiniones: solo administradores. La inserción pública no cambia.
drop policy if exists "tablero leer prevalidacion" on public.lectour_prevalidacion;
create policy "tablero leer prevalidacion" on public.lectour_prevalidacion
  for select to authenticated using ((select privado.es_admin()));

-- Cuentas registradas en el sitio, solo para administradores.
create or replace function public.tablero_cuentas()
returns table (email text, nombre text, creada timestamptz, ultimo_ingreso timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.es_admin() then
    raise exception 'no autorizado' using errcode = '42501';
  end if;
  return query
    select u.email::text, (u.raw_user_meta_data->>'nombre')::text, u.created_at, u.last_sign_in_at
    from auth.users u order by u.created_at desc;
end;
$$;
revoke all on function public.tablero_cuentas() from public, anon;
grant execute on function public.tablero_cuentas() to authenticated;

-- Dar acceso a otra cuenta (Supabase → SQL Editor):
--   insert into public.lectua_admins (user_id)
--   select id from auth.users where email = 'correo@ejemplo.com';
