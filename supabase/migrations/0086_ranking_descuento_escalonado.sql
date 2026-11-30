-- 0086 · Ranking: descuento INTERNO escalonado para quienes repiten en el Top 3 (no se muestra a los alumnos). Idempotente. Correr después de 0085 (o de 0083).
-- Regla: quien terminó en el Top 3 del mes anterior arranca el mes con un descuento en sus puntos:
--   1.er mes seguido en el Top 3 → ranking_penal_top3 % (80), 2.º mes seguido → +ranking_penal_paso (5) = 85 %, 3.º → 90 %, y así hasta ranking_penal_max (90).
--   Si un mes NO termina en el Top 3, la racha se corta y el mes siguiente no tiene descuento.
--   "Terminar en el Top 3" se mide con los puntos YA descontados de ese mes (los que quedaron guardados al cierre).
--   Rige desde el ranking de diciembre de 2026 (la racha empieza a contarse con el Top 3 de noviembre de 2026).
-- Cambia: ranking_penalizados ahora devuelve (user_id, pct) y ya no se puede llamar desde el navegador (solo la usan las funciones del ranking);
--   ranking_penalizados_admin (solo administradores) la usa la pantalla del ranking para marcar el descuento SOLO al administrador.
--   ranking_mes_calc y ranking_detalle usan el % de cada persona.
-- Ajustes (tabla ajustes, editables por el administrador en la página del ranking): ranking_penal_top3 = 80, ranking_penal_paso = 5, ranking_penal_max = 90.
-- ATENCIÓN: esta migración fija ranking_penal_top3 en 80 y ranking_penal_paso en 5 (pisa lo anterior). Los meses ya cerrados no cambian (el resultado de noviembre ya está guardado).

insert into public.ajustes (clave, valor) values ('ranking_penal_top3', '80') on conflict (clave) do update set valor = excluded.valor;
insert into public.ajustes (clave, valor) values ('ranking_penal_paso', '5') on conflict (clave) do update set valor = excluded.valor;
insert into public.ajustes (clave, valor) values ('ranking_penal_max', '90') on conflict (clave) do nothing;

-- 1) Quién tiene descuento este mes y de cuánto. Cambia el tipo de retorno: se borra y se vuelve a crear.
drop function if exists public.ranking_penalizados(text);
create function public.ranking_penalizados(p_mes text) returns table(user_id uuid, pct int)
language plpgsql volatile security definer set search_path = public as $$
#variable_conflict use_column
declare
  base int := least(100, greatest(0, public.ajuste_num('ranking_penal_top3', 80)));
  paso int := greatest(0, public.ajuste_num('ranking_penal_paso', 5));
  tope int := least(100, greatest(0, public.ajuste_num('ranking_penal_max', 90)));
  prev text; m text; n int; u uuid;
begin
  if p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' or p_mes < '2026-12' then return; end if;
  if base <= 0 then return; end if;
  prev := to_char((p_mes || '-01')::date - interval '1 month', 'YYYY-MM');
  for u in
    select x.user_id from (
      select r.user_id, row_number() over (order by r.puntos desc, r.nombre) as rn from public.ranking_mes(prev) r
    ) x where x.rn <= 3
  loop
    n := 1; m := prev;
    loop
      m := to_char((m || '-01')::date - interval '1 month', 'YYYY-MM');
      exit when m < '2026-11';
      exit when not exists (
        select 1 from (
          select r.user_id, row_number() over (order by r.puntos desc, r.nombre) as rn from public.ranking_mes(m) r
        ) y where y.rn <= 3 and y.user_id = u
      );
      n := n + 1;
    end loop;
    user_id := u;
    pct := least(tope, base + paso * (n - 1));
    return next;
  end loop;
end $$;
revoke all on function public.ranking_penalizados(text) from public, authenticated;

-- Versión para la pantalla del ranking: solo administradores.
create or replace function public.ranking_penalizados_admin(p_mes text) returns table(user_id uuid, pct int)
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.es_admin() then return; end if;
  return query select z.user_id, z.pct from public.ranking_penalizados(p_mes) z;
end $$;
revoke all on function public.ranking_penalizados_admin(text) from public;
grant execute on function public.ranking_penalizados_admin(text) to authenticated;

-- 2) Cálculo del mes: cada persona con su propio %.
create or replace function public.ranking_mes_calc(p_mes text)
returns table(user_id uuid, nombre text, puntos int, resultados int, preguntas int, respuestas int, utiles int, likes int, certificados int, referidos int)
language plpgsql volatile security definer set search_path = public as $$
#variable_conflict use_column
begin
  return query
  with pen as (select z.user_id as uid, z.pct as p from public.ranking_penalizados(p_mes) z),
  b as (
    select x.user_id as uid, x.nombre as nom,
           (x.puntos * (100 - coalesce((select pen.p from pen where pen.uid = x.user_id), 0))) / 100 as pts,
           x.resultados as r, x.preguntas as q, x.respuestas as a, x.utiles as u, x.likes as l, x.certificados as c, x.referidos as rf
    from public.ranking_mes_base_x(p_mes, '{}'::uuid[], '{}'::uuid[]) x
  )
  select b.uid, b.nom, b.pts::int, b.r, b.q, b.a, b.u, b.l, b.c, b.rf from b where b.pts > 0 order by 3 desc, 2;
end $$;
revoke all on function public.ranking_mes_calc(text) from public, authenticated;

-- 3) Pantalla de revisión (solo administradores): mismas reglas, con el % de cada persona.
create or replace function public.ranking_detalle(p_mes text, p_user uuid)
returns table(tipo text, dia date, cuando timestamptz, pts numeric, post_id uuid, com_id uuid, otro text)
language plpgsql volatile security definer set search_path = public as $$
#variable_conflict use_column
declare
  t0 timestamptz; t1 timestamptz; pc int; pr int; prv int; tope int; pfoto int; pliq int; pliqr int;
  pct int := 0;
  t10 uuid[]; ex uuid[]; esp boolean;
begin
  if not public.es_admin() then raise exception 'Solo el administrador puede ver esto.'; end if;
  if p_mes !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Mes no válido.'; end if;
  t0 := (public.ranking_cierre(to_char((p_mes || '-01')::date - interval '1 month', 'YYYY-MM')) + 1)::timestamp at time zone 'America/Asuncion';
  t1 := (public.ranking_cierre(p_mes) + 1)::timestamp at time zone 'America/Asuncion';
  pc := public.ajuste_num('ranking_pts_certificado', 10);
  pr := public.ajuste_num('ranking_pts_ref', 5);
  prv := public.ajuste_num('ranking_pts_ref_vip', 10);
  tope := public.ajuste_num('ranking_ref_tope', 10);
  pfoto := public.ajuste_num('ranking_pts_foto', 5);
  pliq := public.ajuste_num('ranking_pts_liquid', 5);
  pliqr := public.ajuste_num('ranking_pts_liquid_real', 5);
  if p_mes < '2026-11' then pliq := 5; pliqr := 5; end if;

  -- ¿Participa en el ranking de ese mes? (mismas condiciones que ranking_mes_base_x)
  if not exists (
    select 1 from public.perfiles pf
    where pf.id = p_user and pf.rol <> 'admin' and pf.prueba_hasta is null
      and ((pf.plan <> 'gratis' and (pf.vence is null or pf.vence >= (t0 at time zone 'America/Asuncion')::date))
           or (pf.es_alumno and pf.vence is not null and pf.vence >= (t0 at time zone 'America/Asuncion')::date))
  ) then return; end if;

  -- Sin reglas del Top 3 ni del Top 10: nadie queda excluido y todos los me gusta valen 1. El descuento (pct) depende de cuántos meses seguidos lleva en el Top 3.
  t10 := '{}'::uuid[]; ex := '{}'::uuid[];
  select z.pct into pct from public.ranking_penalizados(p_mes) z where z.user_id = p_user;
  esp := found;

  return query
  with ev as (
    select q.uid, q.d, q.t, q.pts::numeric as pts, q.tp, q.pid, null::uuid as cid, null::text as ot from (
      select p.user_id as uid, (p.created_at at time zone 'America/Asuncion')::date as d, p.created_at as t,
             case when p.canal = 'resultados' then 3 + (case when p.imagen_url is not null then 1 else 0 end) else 2 end as pts,
             p.canal::text as tp, p.id as pid,
             row_number() over (partition by p.user_id, (p.created_at at time zone 'America/Asuncion')::date, p.canal order by p.created_at) as rn
      from public.publicaciones p
      where p.user_id = p_user and p.canal in ('preguntas', 'resultados') and p.created_at >= t0 and p.created_at < t1
        and (length(btrim(p.cuerpo)) + length(btrim(p.titulo)) >= 15 or p.imagen_url is not null)
    ) q where q.rn <= 2
    union all
    select y.user_id, y.d, y.t, 1::numeric, 'respuesta'::text, y.post_id, y.com_id, null::text
    from (
      select x.user_id, x.d, x.t, x.post_id, x.com_id, row_number() over (partition by x.user_id, x.d order by x.t) as rd
      from (
        select c.user_id, (c.created_at at time zone 'America/Asuncion')::date as d, c.created_at as t, c.post_id, c.id as com_id,
               row_number() over (partition by c.user_id, c.post_id order by c.created_at) as rp
        from public.comentarios c join public.publicaciones p on p.id = c.post_id
        where c.user_id = p_user and length(btrim(c.cuerpo)) >= 20 and c.user_id <> p.user_id
          and not (c.user_id = any(ex) and p.user_id = any(ex))
      ) x
      where x.rp = 1 and x.t >= t0 and x.t < t1
    ) y where y.rd <= 5
    union all
    select u.user_id, u.d, u.t, 5::numeric, 'util'::text, u.post_id, u.com_id, null::text
    from (
      select c.user_id, (c.created_at at time zone 'America/Asuncion')::date as d, c.created_at as t, c.post_id, c.id as com_id,
             row_number() over (partition by c.user_id, c.post_id order by c.created_at) as ru
      from public.comentarios c join public.publicaciones p on p.id = c.post_id
      where c.user_id = p_user and c.util and c.user_id <> p.user_id
        and not (c.user_id = any(ex) and p.user_id = any(ex))
    ) u where u.ru = 1 and u.t >= t0 and u.t < t1
    union all
    select ce.user_id, (ce.emitido_at at time zone 'America/Asuncion')::date, ce.emitido_at, pc::numeric, 'certificado'::text, null::uuid, null::uuid, cu.nombre
    from public.certificados ce join public.cursos cu on cu.id = ce.curso_id
    where ce.user_id = p_user and ce.emitido_at >= t0 and ce.emitido_at < t1
    union all
    select r.user_id, (r.t at time zone 'America/Asuncion')::date, r.t, pr::numeric, 'ref'::text, null::uuid, null::uuid, r.nom
    from (
      select x.referido_por as user_id, x.t, x.nom, row_number() over (partition by x.referido_por order by x.t) as rn
      from (
        select pf.referido_por, (select min(g.completada_at) from public.progreso g where g.user_id = pf.id) as t,
               coalesce(nullif(btrim(pf.nombre), ''), split_part(pf.email, '@', 1)) as nom
        from public.perfiles pf where pf.referido_por = p_user
      ) x where x.t >= t0 and x.t < t1
    ) r where r.rn <= tope
    union all
    select pf.referido_por, (pf.vip_desde at time zone 'America/Asuncion')::date, pf.vip_desde, prv::numeric, 'refvip'::text, null::uuid, null::uuid,
           coalesce(nullif(btrim(pf.nombre), ''), split_part(pf.email, '@', 1))
    from public.perfiles pf
    where pf.referido_por = p_user and pf.plan <> 'gratis' and pf.vip_desde >= t0 and pf.vip_desde < t1
    union all
    select pf.id, (pf.avatar_desde at time zone 'America/Asuncion')::date, pf.avatar_desde, pfoto::numeric, 'foto'::text, null::uuid, null::uuid, null::text
    from public.perfiles pf where pf.id = p_user and pf.avatar_desde >= t0 and pf.avatar_desde < t1
    union all
    select li.user_id, (li.revisado_at at time zone 'America/Asuncion')::date, li.revisado_at, pliq::numeric, 'liquid'::text, null::uuid, null::uuid, li.cuenta
    from public.liquid_cuentas li where li.user_id = p_user and li.estado = 'aprobado' and li.revisado_at >= t0 and li.revisado_at < t1
    union all
    select li.user_id, (li.reward_at at time zone 'America/Asuncion')::date, li.reward_at, pliqr::numeric, 'liquidreal'::text, null::uuid, null::uuid, li.cuenta
    from public.liquid_cuentas li where li.user_id = p_user and li.estado = 'aprobado' and li.reward_at >= t0 and li.reward_at < t1
    union all
    select p.user_id, (l.created_at at time zone 'America/Asuncion')::date, l.created_at,
           (case when l.user_id = any(t10) and p.user_id = any(t10) then 0.5 else 1 end)::numeric, 'like'::text, l.post_id, null::uuid, l.nom
    from (
      select l2.post_id, l2.user_id, l2.created_at, coalesce(nullif(btrim(pl.nombre), ''), split_part(pl.email, '@', 1)) as nom,
             row_number() over (partition by l2.post_id order by l2.created_at) as rn
      from public.likes l2 join public.publicaciones p2 on p2.id = l2.post_id left join public.perfiles pl on pl.id = l2.user_id
      where p2.user_id = p_user and not (l2.user_id = any(ex) and p2.user_id = any(ex))
    ) l
    join public.publicaciones p on p.id = l.post_id
    where l.rn <= 10 and l.user_id <> p.user_id and p.canal in ('preguntas', 'resultados') and l.created_at >= t0 and l.created_at < t1
  ),
  -- Tope de 12 puntos al día para lo que tiene tope (todo menos útiles, certificados, referidos, foto y Liquid): se cuenta en orden cronológico.
  capt as (
    select e.*,
      case when e.tp in ('util', 'certificado', 'ref', 'refvip', 'foto', 'liquid', 'liquidreal') then e.pts
           else greatest(0::numeric, least(e.pts, 12 - coalesce(sum(case when e.tp in ('util', 'certificado', 'ref', 'refvip', 'foto', 'liquid', 'liquidreal') then 0 else e.pts end)
                 over (partition by e.d order by e.t, e.tp, e.pid, e.cid, e.ot rows between unbounded preceding and 1 preceding), 0)))
      end as cuenta
    from ev e
  ),
  fin as (
    select c.tp, c.d, c.t, c.cuenta, c.pid, c.cid, c.ot from capt c where c.cuenta > 0
    union all
    select 'ajuste'::text, (a.created_at at time zone 'America/Asuncion')::date, a.created_at, a.puntos::numeric, null::uuid, null::uuid, a.motivo
    from public.ranking_ajustes a where a.mes = p_mes and a.user_id = p_user and a.puntos <> 0
  ),
  tt as (
    select coalesce(sum(f.cuenta) filter (where f.tp <> 'ajuste'), 0) as s, coalesce(sum(f.cuenta) filter (where f.tp = 'ajuste'), 0) as a from fin f
  ),
  bs as (select (floor(tt.s) + tt.a)::int as b, (floor(tt.s) - tt.s) as red from tt)
  select f.tp, f.d, f.t, f.cuenta, f.pid, f.cid, f.ot from fin f
  union all
  select 'redondeo'::text, null::date, null::timestamptz, bs.red, null::uuid, null::uuid, 'Redondeo hacia abajo'::text from bs where bs.red <> 0
  union all
  select 'penal'::text, null::date, null::timestamptz, (((bs.b * (100 - pct)) / 100) - bs.b)::numeric, null::uuid, null::uuid, ('Descuento por seguir en el Top 3 (−' || pct || ' %)')::text
  from bs where esp and ((bs.b * (100 - pct)) / 100) - bs.b <> 0;
end $$;
revoke all on function public.ranking_detalle(text, uuid) from public;
grant execute on function public.ranking_detalle(text, uuid) to authenticated;

notify pgrst, 'reload schema';
