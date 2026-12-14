-- Tabla de reservas de Lectours. Ejecutar una vez en Supabase → SQL Editor.
create table if not exists public.lectour_reservas (
  id                    uuid primary key default gen_random_uuid(),
  referencia            text unique not null,
  plan_id               text not null,
  fecha                 date not null,
  personas              int  not null check (personas between 1 and 6),
  nombre                text not null,
  email                 text not null,
  celular               text not null,
  monto_centavos        bigint not null,
  estado                text not null default 'PENDIENTE',  -- PENDIENTE, APPROVED, DECLINED, VOIDED, ERROR
  metodo_pago           text,
  wompi_transaccion_id  text,
  created_at            timestamptz not null default now(),
  actualizado_at        timestamptz
);

create index if not exists lectour_reservas_cupo_idx on public.lectour_reservas (plan_id, fecha, estado);

-- Sin políticas públicas: solo las funciones /api (con la llave service_role) leen y escriben.
alter table public.lectour_reservas enable row level security;
