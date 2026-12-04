-- 0089 · Se quita Liquid de la plataforma (ahora el único broker es Exness): los puntos por "cuenta de Liquid aprobada" pasan a 0. Idempotente. Correr después de 0088.
-- Efecto: desde ahora ninguna cuenta aprobada suma puntos en el ranking de los meses abiertos. Los meses ya cerrados conservan lo guardado.
-- Los datos de la tabla liquid_cuentas y de liquid_csv NO se borran (quedan sin mostrarse).

insert into public.ajustes (clave, valor) values ('ranking_pts_liquid', '0') on conflict (clave) do update set valor = excluded.valor;
insert into public.ajustes (clave, valor) values ('ranking_pts_liquid_real', '0') on conflict (clave) do update set valor = excluded.valor;

notify pgrst, 'reload schema';
