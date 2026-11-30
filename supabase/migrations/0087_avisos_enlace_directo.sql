-- 0087 · Avisos de la campana: "respondió tu publicación" / "te mencionó" ahora llevan DIRECTO a la publicación (y a la respuesta). Idempotente. Correr después de 0086.
-- Antes el enlace era /comunidad#pID y no abría la publicación si no estaba entre las últimas. Ahora: /comunidad?p=ID&c=RESPUESTA#pID.
-- Los avisos ya creados se corrigen en pantalla (layout), sin tocar la tabla.

create or replace function public.publicaciones_menciones() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.avisar_menciones(coalesce(new.titulo, '') || ' ' || coalesce(new.cuerpo, ''), new.user_id, null, new.autor || ' te mencionó en la comunidad', '/comunidad?p=' || new.id || '#p' || new.id);
  return new;
end $$;

create or replace function public.comentarios_avisos() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record; url text := '/comunidad?p=' || new.post_id || '&c=' || new.id || '#p' || new.post_id;
begin
  select user_id, titulo, cuerpo into p from public.publicaciones where id = new.post_id;
  if found and p.user_id <> new.user_id then
    insert into public.notificaciones (titulo, cuerpo, enlace, solo_miembros, user_id)
    values (new.autor || ' respondió tu publicación', left(btrim(new.cuerpo), 90), url, false, p.user_id);
  end if;
  perform public.avisar_menciones(new.cuerpo, new.user_id, case when found then p.user_id end, new.autor || ' te mencionó en una respuesta', url);
  return new;
end $$;

notify pgrst, 'reload schema';
