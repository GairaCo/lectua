-- Prevalidación del Lectour de Gabo: pre-reservas (sin pago) y opiniones del landing.
-- Ejecutar UNA vez en Supabase → SQL Editor → New query → pegar → Run.

create table if not exists public.lectour_prevalidacion (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  tipo          text not null check (tipo in ('pre-reserva', 'opinion')),
  ruta          text check (char_length(ruta) <= 60),
  fecha         date,
  personas      int check (personas between 1 and 20),
  probabilidad  int check (probabilidad between 1 and 5),
  precio        text check (char_length(precio) <= 30),
  acompanantes  text check (char_length(acompanantes) <= 60),
  cuando        text check (char_length(cuando) <= 60),
  comentario    text check (char_length(comentario) <= 2000),
  nombre        text check (char_length(nombre) <= 120),
  email         text check (char_length(email) <= 160),
  celular       text check (char_length(celular) <= 20),
  acepta_datos  boolean not null default false
);

alter table public.lectour_prevalidacion enable row level security;

-- Cualquiera puede ENVIAR desde la página; nadie puede LEER desde la página.
-- Las respuestas se ven en Supabase → Table Editor → lectour_prevalidacion.
drop policy if exists "enviar prevalidacion" on public.lectour_prevalidacion;
create policy "enviar prevalidacion" on public.lectour_prevalidacion
  for insert to anon, authenticated
  with check (tipo = 'opinion' or (acepta_datos and nombre is not null and celular is not null));

grant insert on public.lectour_prevalidacion to anon, authenticated;
