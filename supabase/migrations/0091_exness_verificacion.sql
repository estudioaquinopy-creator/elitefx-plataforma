-- 0091 · Validación de la cuenta de Exness (cliente de ELITE FX) para dar VIP. Idempotente.
-- La consulta a Exness la hace el servidor con la clave de servicio; los alumnos no leen estas tablas.

alter table public.perfiles add column if not exists exness_email text;
alter table public.perfiles add column if not exists exness_verificado_at timestamptz;
alter table public.perfiles add column if not exists plataforma_hasta date;        -- fin del año de acceso a los cursos dado por el premio (solo si no era alumno antes)
alter table public.perfiles add column if not exists exness_era_alumno boolean not null default false;

-- Una cuenta de Exness (client_uid) solo puede usarse en UNA cuenta de la plataforma.
create table if not exists public.exness_verificaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.perfiles(id) on delete cascade,
  email text not null,
  client_uid text not null,
  cuentas text not null default '',
  ftd_amount int,
  created_at timestamptz not null default now()
);
create unique index if not exists exness_verif_client_uq on public.exness_verificaciones (client_uid);
create unique index if not exists exness_verif_user_uq on public.exness_verificaciones (user_id);
alter table public.exness_verificaciones enable row level security;   -- sin políticas: solo la clave de servicio

-- Intentos de validación (límite anti-abuso por persona).
create table if not exists public.exness_intentos (
  id bigserial primary key,
  user_id uuid not null references public.perfiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists exness_intentos_idx on public.exness_intentos (user_id, created_at);
alter table public.exness_intentos enable row level security;

-- Ajustes (editables en la tabla ajustes).
insert into public.ajustes (clave, valor) values ('exness_obligatorio', '0') on conflict (clave) do nothing;           -- NACE APAGADO (0). Para activar el bloqueo: update public.ajustes set valor = '1' where clave = 'exness_obligatorio'; (0 también es el interruptor de emergencia)
insert into public.ajustes (clave, valor) values ('exness_oferta_hasta', '2026-12-31') on conflict (clave) do nothing; -- los que ya tenían cuenta solo se bloquean hasta esta fecha (inclusive)
insert into public.ajustes (clave, valor) values ('exness_vip_meses', '3') on conflict (clave) do nothing;
insert into public.ajustes (clave, valor) values ('exness_plataforma_meses', '12') on conflict (clave) do nothing;
insert into public.ajustes (clave, valor) values ('exness_ftd_bucket_min', '0') on conflict (clave) do nothing;       -- ver nota en CLAUDE.md: rango mínimo del primer depósito (US$ 100)
insert into public.ajustes (clave, valor)
  values ('exness_desde', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')) on conflict (clave) do nothing; -- quien se registró antes de esto es "existente"

-- Al cumplirse el año del premio, quien NO era alumno antes deja de tener todos los cursos (vuelve a gratuito nuevo).
create or replace function public.exness_cerrar_premios() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.perfiles
     set es_alumno = false
   where plataforma_hasta is not null
     and plataforma_hasta < (now() at time zone 'America/Asuncion')::date
     and plan = 'gratis' and es_alumno = true and exness_era_alumno = false;
  get diagnostics n = row_count;
  update public.perfiles set plataforma_hasta = null
   where plataforma_hasta is not null and plataforma_hasta < (now() at time zone 'America/Asuncion')::date;
  return n;
end $$;
grant execute on function public.exness_cerrar_premios() to authenticated;

notify pgrst, 'reload schema';
