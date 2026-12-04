-- 0090 · Visitas a la oficina y reuniones virtuales: miércoles, jueves y viernes (antes solo miércoles). Idempotente.
-- Quita el check "visitas_miercoles" (0037) y pone uno que acepta miércoles (3), jueves (4) y viernes (5).
-- Las visitas ya agendadas (todas en miércoles) siguen siendo válidas.
alter table public.visitas drop constraint if exists visitas_miercoles;
alter table public.visitas drop constraint if exists visitas_dias;
alter table public.visitas add constraint visitas_dias check (extract(dow from fecha) in (3, 4, 5));
notify pgrst, 'reload schema';
