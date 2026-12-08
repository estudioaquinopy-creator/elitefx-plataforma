import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { clienteAdmin } from "@/lib/supabase/admin";
import { perfilActual, permisos } from "@/lib/sesion";
import CajaTexto from "@/components/CajaTexto";
import Compositor from "@/components/Compositor";
import BotonEnvio from "@/components/BotonEnvio";
import PostModal from "@/components/PostModal";
import FormRespuesta from "@/components/FormRespuesta";
import FormEditarPublicacion from "@/components/FormEditarPublicacion";
import { MOTIVOS_REPORTE } from "@/lib/reportes";
import BotonReportar from "@/components/BotonReportar";
import ImagenZoom from "@/components/ImagenZoom";
import TextoMenciones from "@/components/TextoMenciones";
import { reportar, alternarFijada, editarPublicacion, borrarPublicacion, publicar, confirmarExnessResultado, alternarLike, comentar, borrarComentario, marcarUtil } from "./actions";

export const dynamic = "force-dynamic";

type Pub = { id: string; user_id: string; autor: string; canal: string; titulo: string; cuerpo: string; imagen_url: string | null; imagenes_extra?: string[] | null; created_at: string; editado_at?: string | null; fijada_at?: string | null; leccion_id?: string | null; exness_pedido?: boolean | null; exness_ok_at?: string | null };
type Com = { id: string; post_id: string; user_id: string; autor: string; cuerpo: string; imagen_url?: string | null; imagenes_extra?: string[] | null; created_at: string; util?: boolean };
const CANALES: Record<string, string> = { anuncios: "Anuncios", preguntas: "Preguntas generales", resultados: "Resultados" };
const cuando = (iso: string) => new Date(iso).toLocaleString("es-PY", { timeZone: "America/Asuncion", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const imgsDe = (x: { imagen_url?: string | null; imagenes_extra?: string[] | null }) => [x.imagen_url, ...(x.imagenes_extra ?? [])].filter((u): u is string => !!u);
const ini = (n: string) => (n.trim()[0] || "?").toUpperCase();

export default async function Comunidad({ searchParams }: { searchParams: { canal?: string; error?: string; p?: string; c?: string; leccion?: string; exness?: string } }) {
  const perfil = await perfilActual();
  const perm = await permisos(perfil);
  if (!perm.comunidad) {
    return (
      <>
        <h1>Comunidad</h1>
        <section className="box"><div className="tag">Solo miembros</div><p className="mu">La comunidad es para miembros.</p><Link className="btn sd" href="/ayuda">Quiero ser miembro</Link></section>
      </>
    );
  }
  const filtro = searchParams.canal && CANALES[searchParams.canal] ? searchParams.canal : "";
  const sb = createClient();
  let q = sb.from("publicaciones").select("*").order("created_at", { ascending: false }).limit(60);
  if (filtro) q = q.eq("canal", filtro);
  // Administradores: «Exness por confirmar» muestra solo los resultados pendientes (migración 0093).
  const soloExness = perm.admin && searchParams.exness === "1";
  if (soloExness) q = q.eq("exness_pedido", true).is("exness_ok_at", null);
  // Publicaciones fijadas como importantes (hasta 3): van arriba. Se piden aparte para que, si aún no se corrió la migración 0050, la comunidad siga funcionando.
  let pf = sb.from("publicaciones").select("*").not("fijada_at", "is", null).order("fijada_at", { ascending: false }).limit(3);
  if (filtro) pf = pf.eq("canal", filtro);
  const [{ data: dRec }, { data: dFij }] = await Promise.all([q, soloExness ? Promise.resolve({ data: [] }) : pf]);
  const fijadas = (dFij ?? []) as Pub[];
  const idsFijadas = new Set(fijadas.map((p) => p.id));
  let pubs = [...fijadas, ...((dRec ?? []) as Pub[]).filter((p) => !idsFijadas.has(p.id))];
  // Enlace directo a una publicación (?p=ID, lo usa la revisión del ranking): si no está entre las últimas, se pide aparte para que siempre se abra.
  const pedida = /^[0-9a-f-]{36}$/i.test(searchParams.p ?? "") ? (searchParams.p as string) : "";
  if (pedida && !pubs.some((x) => x.id === pedida)) {
    const { data: ex } = await sb.from("publicaciones").select("*").eq("id", pedida).maybeSingle();
    if (ex) pubs = [ex as Pub, ...pubs];
  }
  const nFijadas = fijadas.length;
  let nReportes = 0;
  if (perm.admin) {
    const rc = await sb.from("reportes").select("id", { count: "exact", head: true }).eq("estado", "pendiente");
    nReportes = rc.error ? 0 : rc.count ?? 0;
  }
  let nExness = 0;
  if (perm.admin) {
    const ec = await sb.from("publicaciones").select("id", { count: "exact", head: true }).eq("exness_pedido", true).is("exness_ok_at", null);
    nExness = ec.error ? 0 : ec.count ?? 0;
  }
  const rr = await sb.from("reportes").select("tipo, post_id, comentario_id").eq("reportado_por", perfil.id).limit(300);
  const misReportes = new Set(((rr.error ? [] : rr.data ?? []) as { tipo: string; post_id: string; comentario_id: string | null }[]).map((x) => x.tipo + ":" + (x.comentario_id ?? x.post_id)));
  const ids = pubs.map((p) => p.id);
  // Me gusta y respuestas se piden a la vez (antes iban una detrás de otra).
  const [{ data: lk }, { data: cm }] = await Promise.all([
    ids.length ? sb.from("likes").select("post_id, user_id").in("post_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? sb.from("comentarios").select("*").in("post_id", ids).order("created_at") : Promise.resolve({ data: [] }),
  ]);
  const likes = (lk ?? []) as { post_id: string; user_id: string }[];
  const coms = (cm ?? []) as Com[];
  // Fotos de perfil de quienes publican o responden (si la migración 0036 aún no se corrió, se muestran las iniciales).
  const quienes = Array.from(new Set([...pubs.map((p) => p.user_id), ...coms.map((c) => c.user_id)]));
  const fotos = new Map<string, string>();
  if (quienes.length) {
    const { data: av } = await sb.rpc("avatares_comunidad", { p_ids: quienes });
    for (const a of (av ?? []) as { id: string; avatar_url: string }[]) fotos.set(a.id, a.avatar_url);
  }
  const avatar = (uid: string, nombre: string) => (fotos.get(uid) ? <img src={fotos.get(uid)} alt="" loading="lazy" /> : ini(nombre));
  // Lecciones a las que se refieren las publicaciones ("sobre la lección") y, si viene ?leccion=ID, la lección de la duda nueva.
  const pideLec = /^[0-9a-f-]{36}$/i.test(searchParams.leccion ?? "") ? (searchParams.leccion as string) : "";
  const idsLec = Array.from(new Set([...pubs.map((p) => p.leccion_id).filter((x): x is string => !!x), ...(pideLec ? [pideLec] : [])]));
  const lecInfo = new Map<string, { titulo: string; curso_id: string; curso: string }>();
  if (idsLec.length) {
    const { data: ls } = await sb.from("lecciones").select("id, titulo, curso_id").in("id", idsLec);
    const lecs = (ls ?? []) as { id: string; titulo: string; curso_id: string }[];
    const cids = Array.from(new Set(lecs.map((l) => l.curso_id)));
    const { data: cs } = cids.length ? await sb.from("cursos").select("id, nombre").in("id", cids) : { data: [] };
    const cn = new Map(((cs ?? []) as { id: string; nombre: string }[]).map((c) => [c.id, c.nombre]));
    for (const l of lecs) lecInfo.set(l.id, { titulo: l.titulo, curso_id: l.curso_id, curso: cn.get(l.curso_id) ?? "" });
  }
  const lecNueva = pideLec ? lecInfo.get(pideLec) : undefined;
  const inicialDuda = perm.comunidad && lecNueva ? { titulo: ("Duda: " + lecNueva.titulo).slice(0, 140), leccionId: pideLec, etiqueta: (lecNueva.curso ? lecNueva.curso + " › " : "") + lecNueva.titulo } : undefined;
  // Quiénes son administradores (solo sus enlaces se resaltan): se leen con la clave de servicio, solo los ids. Sin ella, al menos las propias.
  const adminIds = new Set<string>(perm.admin ? [perfil.id] : []);
  const ca = clienteAdmin();
  if (ca) {
    const { data: ads } = await ca.from("perfiles").select("id").eq("rol", "admin");
    for (const a of (ads ?? []) as { id: string }[]) adminIds.add(a.id);
  }
  const opciones = perm.admin ? ["anuncios", "preguntas", "resultados"] : ["preguntas", "resultados"];
  const volver = "/comunidad" + (filtro ? "?canal=" + filtro : "");

  return (
    <>
      <h1>Comunidad</h1>
      <p className="sub">Comparte tus resultados, resuelve dudas y apoya a otros alumnos.</p>
      {perm.admin && <p style={{ margin: "0 0 14px", display: "flex", gap: 8, flexWrap: "wrap" }}><Link className="btn sd s" href="/comunidad/reportes">⚑ Reportes{nReportes > 0 ? " (" + nReportes + ")" : ""}</Link>{(nExness > 0 || soloExness) && <Link className="btn sd s" href={soloExness ? "/comunidad" : "/comunidad?exness=1"}>{soloExness ? "✕ Ver todo" : "✅ Exness por confirmar (" + nExness + ")"}</Link>}</p>}
      {searchParams.error && <p className="alerta">{searchParams.error}</p>}

      {perm.comunidad ? (
        <Compositor action={publicar} iniciales={perfil.avatar_url ? <img src={perfil.avatar_url} alt="" /> : ini(perfil.nombre || perfil.email)} opciones={opciones.map((c) => ({ value: c, label: CANALES[c] }))} inicial={inicialDuda} exnessVerificado={!!perfil.exness_verificado_at && !perm.admin} />
      ) : (
        <section className="box">
          <div className="tag">Modo lectura</div>
          <p className="mu">En el plan gratuito puedes leer la comunidad, pero no publicar, dar me gusta ni responder. Hazte miembro para participar.</p>
          <Link className="btn sd" href="/ayuda">Quiero ser miembro</Link>
        </section>
      )}

      <div className="chips">
        <Link href="/comunidad" className={!filtro ? "chip on" : "chip"}>Todo</Link>
        {Object.entries(CANALES).map(([k, n]) => <Link key={k} href={"/comunidad?canal=" + k} className={filtro === k ? "chip on" : "chip"}>{n}</Link>)}
      </div>

      {pubs.length === 0 && <section className="box"><p className="mu">Todavía no hay publicaciones.</p></section>}
      {pubs.map((p) => {
        const nl = likes.filter((l) => l.post_id === p.id).length;
        const mio = likes.some((l) => l.post_id === p.id && l.user_id === perfil.id);
        const rs = coms.filter((c) => c.post_id === p.id);
        const imgs = imgsDe(p);
        const lec = p.leccion_id ? lecInfo.get(p.leccion_id) : undefined;
        const cabecera = (
          <div className="post-h">
            <span className="av2">{avatar(p.user_id, p.autor)}</span>
            <div className="post-n"><b>{p.autor}</b><small className="mu" style={{ display: "block" }}>{cuando(p.created_at)}{p.editado_at ? " · editado" : ""}</small></div>
            {p.fijada_at && <span className="pill fijada fijada-i" style={{ marginLeft: "auto" }} title="Importante" aria-label="Importante">📌</span>}
            {p.exness_ok_at && <span className="pill pos" style={{ marginLeft: "auto" }} title="Resultado de la cuenta de Exness confirmado por el equipo">✅ Exness</span>}
            <span className={"pill c-" + p.canal} style={{ marginLeft: p.fijada_at || p.exness_ok_at ? 6 : "auto" }}>{CANALES[p.canal]}</span>
          </div>
        );
        const vista = (
          <section className="box post2 pvbox">
            {cabecera}
            <div className="pv-in">
              <div className="pv-t">
                {p.titulo && <b className="pv-ti">{p.titulo}</b>}
                {lec && <small className="mu" style={{ display: "block" }}>📚 {lec.curso ? lec.curso + " › " : ""}{lec.titulo}</small>}
                {p.cuerpo && <p className="pv-tx"><span><TextoMenciones texto={p.cuerpo} enlaces={adminIds.has(p.user_id) ? "resaltar" : undefined} /></span></p>}
              </div>
              {imgs.length > 0 && <span className="pv-imgw"><img className="pv-img" src={imgs[0]} alt="" loading="lazy" />{imgs.length > 1 && <span className="pv-mas">+{imgs.length - 1}</span>}</span>}
            </div>
          </section>
        );
        return (
          <PostModal
            key={p.id} id={p.id} vista={vista} nl={nl} mio={mio} nc={rs.length} puedeLike={perm.comunidad} alternar={alternarLike}
            detalle={
              <div className="post2">
                {cabecera}
                {p.titulo && <h2 style={{ margin: "4px 0 6px" }}>{p.titulo}</h2>}
                {lec && p.leccion_id && <p style={{ margin: "0 0 6px" }}><Link className="pill" href={"/cursos/" + lec.curso_id + "?l=" + p.leccion_id}>📚 Sobre la lección: {lec.curso ? lec.curso + " › " : ""}{lec.titulo}</Link></p>}
                {p.cuerpo && <p style={{ whiteSpace: "pre-wrap", margin: "6px 0 0" }}><TextoMenciones texto={p.cuerpo} enlaces={adminIds.has(p.user_id) ? "activo" : undefined} /></p>}
                {imgs.length === 1 && <ImagenZoom className="pimg" src={imgs[0]} alt="Imagen de la publicación" />}
                {imgs.length > 1 && <div className="pgal">{imgs.map((u, i) => <ImagenZoom key={u} className="pimg" src={u} alt={"Imagen " + (i + 1) + " de la publicación"} />)}</div>}
              </div>
            }
            extras={(perm.admin || p.user_id === perfil.id || perm.comunidad) ? (
              <>
                {perm.admin && (p.fijada_at || nFijadas < 3) && (
                  <form action={alternarFijada}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="fijar" value={p.fijada_at ? "0" : "1"} /><button className="lk">{p.fijada_at ? "Quitar de importantes" : "📌 Fijar como importante"}</button></form>
                )}
                {perm.admin && p.canal === "resultados" && !!p.imagen_url && (
                  p.exness_ok_at
                    ? <form action={confirmarExnessResultado}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="0" /><button className="lk">✅ Exness confirmado · Quitar</button></form>
                    : <form action={confirmarExnessResultado}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="ok" value="1" /><button className="lk">{p.exness_pedido ? "✅ Confirmar resultado de Exness (+5)" : "Marcar como resultado de Exness (+5)"}</button></form>
                )}
                {p.user_id === perfil.id && p.exness_pedido && !p.exness_ok_at && <small className="mu">⏳ Tu resultado de Exness está en revisión</small>}
                {p.user_id === perfil.id && perm.comunidad && <FormEditarPublicacion action={editarPublicacion} id={p.id} titulo={p.titulo} cuerpo={p.cuerpo} />}
                {p.user_id !== perfil.id && perm.comunidad && <BotonReportar action={reportar} motivos={MOTIVOS_REPORTE} campos={{ tipo: "publicacion", post_id: p.id }} ya={misReportes.has("publicacion:" + p.id)} />}
                {(perm.admin || p.user_id === perfil.id) && <form action={borrarPublicacion} style={{ marginLeft: "auto" }}><input type="hidden" name="id" value={p.id} /><button className="lk">Eliminar publicación</button></form>}
              </>
            ) : null}
            respuestas={
              <>
                {rs.map((c) => (
                  <div key={c.id} id={"c" + c.id} className="resp">
                    <span className="av2 s">{avatar(c.user_id, c.autor)}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b>{c.autor}</b> <small className="mu">{cuando(c.created_at)}</small>{c.util && <span className="pill pos" style={{ marginLeft: 8 }}>✓ Respuesta útil</span>}
                      {c.cuerpo && <p style={{ whiteSpace: "pre-wrap", margin: "2px 0 0" }}><TextoMenciones texto={c.cuerpo} enlaces={adminIds.has(c.user_id) ? "activo" : undefined} /></p>}
                      {imgsDe(c).length > 0 && <div className="pgal rgal">{imgsDe(c).map((u, i) => <ImagenZoom key={u} className="pimg" src={u} alt={"Imagen " + (i + 1) + " de la respuesta"} />)}</div>}
                      <div className="resp-acc">
                      {(perm.admin || p.user_id === perfil.id) && c.user_id !== p.user_id && (
                        <form action={marcarUtil}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="post" value={p.id} /><input type="hidden" name="volver" value={volver} /><input type="hidden" name="util" value={c.util ? "0" : "1"} /><button className="lk">{c.util ? "Quitar útil" : "Marcar útil"}</button></form>
                      )}
                      {c.user_id !== perfil.id && perm.comunidad && <BotonReportar action={reportar} motivos={MOTIVOS_REPORTE} campos={{ tipo: "comentario", post_id: p.id, comentario_id: c.id }} ya={misReportes.has("comentario:" + c.id)} />}
                      {(perm.admin || c.user_id === perfil.id) && (
                        <form action={borrarComentario}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="post" value={p.id} /><input type="hidden" name="volver" value={volver} /><button className="lk">Eliminar</button></form>
                      )}
                      </div>
                    </div>
                  </div>
                ))}
                {perm.comunidad && (
                  <FormRespuesta action={comentar} id={p.id} />
                )}
              </>
            }
          />
        );
      })}
    </>
  );
}
