-- 0089 · Ranking anual SIN el descuento interno (puestos 1–20 del mes anterior): el descuento solo aplica al ranking MENSUAL. Idempotente. Correr después de 0088.
-- Antes el anual sumaba ranking_mes (ya con descuento). Ahora, desde diciembre de 2026 (cuando empieza el descuento), cada mes suma los puntos SIN descontar
-- (ranking_mes_base_x, incluye los ajustes manuales del admin); los meses anteriores a diciembre de 2026 siguen sumando ranking_mes como siempre.
-- Nota: para los meses desde diciembre ya cerrados, los puntos se recalculan con las reglas vigentes (el cierre guarda el valor con descuento).

create or replace function public.ranking_anual(p_anio int)
returns table(user_id uuid, nombre text, puntos int, meses int, boletos int, elegible boolean)
language plpgsql volatile security definer set search_path = public as $$
#variable_conflict use_column
declare
  pb int := greatest(1, public.ajuste_num('sorteo_pts_boleto', 50));
  mm int := greatest(1, public.ajuste_num('sorteo_min_meses', 6));
  hoy date := (now() at time zone 'America/Asuncion')::date;
begin
  if p_anio < 2026 or p_anio > 2100 then raise exception 'Año no válido.'; end if;
  return query
  with m as (
    select to_char(make_date(p_anio, g.n, 1), 'YYYY-MM') as mes from generate_series(1, 12) g(n)
    where make_date(p_anio, g.n, 1) <= hoy + 31
  ),
  r as (
    select m.mes, x.user_id as uid, x.nombre as nom, x.puntos as pts
    from m, public.ranking_mes(m.mes) x
    where m.mes < '2026-12'
    union all
    select m.mes, y.user_id, y.nombre, y.puntos
    from m, public.ranking_mes_base_x(m.mes, '{}'::uuid[], '{}'::uuid[]) y
    where m.mes >= '2026-12' and y.puntos > 0
  )
  select r.uid, max(r.nom), sum(r.pts)::int, (count(*) filter (where r.pts > 0))::int,
         (sum(r.pts) / pb)::int, (count(*) filter (where r.pts > 0)) >= mm
  from r group by r.uid order by 3 desc, 2;
end $$;
grant execute on function public.ranking_anual(int) to authenticated;

notify pgrst, 'reload schema';
