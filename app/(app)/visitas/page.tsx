import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { perfilActual, hoyPY, vipVigente } from "@/lib/sesion";
import { HORAS, TEMAS, proximosDias, visitaVigente, fechaLarga, horaCorta, whatsapp } from "@/lib/visitas";
import { agendarVisita, cancelarVisita, revisarVisita, proponerHorario, responderPropuesta, marcarResultado, resenarVisita } from "./actions";
import { leerAjustes } from "@/lib/ajustes";
import FormVisita from "@/components/FormVisita";

export const dynamic = "force-dynamic";

type Visita = { id: string; user_id: string; fecha: string; hora: string; tema: string; detalle: string; estado: string; nota: string; created_at: string; revisado_at?: string | null; encargado_id?: string | null; encargado_nombre?: string; propuesta_fecha?: string | null; propuesta_hora?: string | null; resultado?: string | null; resena_estrellas?: number | null; resena_texto?: string; resena_at?: string | null; modalidad?: string; educador_id?: string | null; enlace_meet?: string };
type Seg = { visita_id: string; nota: string; pendiente: boolean };
const estrellas = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);
const ETIQ: Record<string, string> = { pendiente: "Pendiente de aprobación", aprobada: "Aprobada", propuesta: "Nuevo horario propuesto", rechazada: "Rechazada", cancelada: "Cancelada" };
const esVirtual = (v: { modalidad?: string }) => v.modalidad === "virtual";
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export default async function Visitas({ searchParams }: { searchParams: { ok?: string; error?: string; m?: string } }) {
  const perfil = await perfilActual();
  const sb = createClient();
  const hoy = hoyPY();
  const admin = perfil.rol === "admin"; // en modo alumno se comporta como alumno (perfilActual cambia el rol)
  const vip = admin || (vipVigente(perfil) && !perfil.prueba_hasta);
  const msgs = (
    <>
      {searchParams.ok && <p className="okmsg">{searchParams.ok}</p>}
      {searchParams.error && <p className="alerta">{searchParams.error}</p>}
    </>
  );

  if (!vip) {
    return (
      <>
        <h1>Agendar visita</h1>
        <section className="box"><div className="tag">{perfil.prueba_hasta ? "No incluido en la prueba" : perfil.plan !== "gratis" ? "Tu membresía VIP venció" : "Solo miembros VIP"}</div><p className="mu">{perfil.prueba_hasta ? "Las visitas a la oficina no están incluidas en la prueba gratuita. " : ""}Los miembros VIP pueden visitar nuestras oficinas para resolver dudas, cargar brokers, configurar MetaTrader o revisar la estrategia.</p></section>
      </>
    );
  }

  // ---------- Administrador ----------
  if (admin) {
    const cupo = Math.max(1, Number((await leerAjustes()).visitas_cupo) || 1);
    const { data: adm } = await sb.from("perfiles").select("id, nombre").eq("rol", "admin").order("nombre");
    const todosAdmins = (adm ?? []) as { id: string; nombre: string }[];
    // Solo los educadores reciben a la gente (los demás administradores pueden aprobar). Sin la migración 0081 se ofrecen todos.
    const { data: edu } = await sb.rpc("visitas_educadores");
    const admins = edu && (edu as { id: string; nombre: string }[]).length > 0 ? (edu as { id: string; nombre: string }[]) : todosAdmins;
    const { data } = await sb.from("visitas").select("*").order("fecha").order("hora").limit(300);
    const todas = (data ?? []) as Visita[];
    const { data: segRaw } = await sb.from("visitas_seguimiento").select("visita_id, nota, pendiente"); // sin la migración 0065 viene vacío
    const seg = new Map(((segRaw ?? []) as Seg[]).map((x) => [x.visita_id, x]));
    const ids = Array.from(new Set(todas.map((v) => v.user_id)));
    const { data: ps } = await sb.from("perfiles").select("id, nombre, email, telefono").in("id", ids.concat(["00000000-0000-0000-0000-000000000000"]));
    const quien = new Map(((ps ?? []) as { id: string; nombre: string; email: string; telefono: string | null }[]).map((p) => [p.id, p]));
    const pend = todas.filter((v) => v.estado === "pendiente" && visitaVigente(v.fecha, v.hora));
    const prox = todas.filter((v) => v.estado === "aprobada" && !v.resultado && visitaVigente(v.fecha, v.hora));
    const porMarcar = todas.filter((v) => v.estado === "aprobada" && !v.resultado && !visitaVigente(v.fecha, v.hora));
    const conSeguimiento = todas.filter((v) => seg.get(v.id)?.pendiente);
    const prop = todas.filter((v) => v.estado === "propuesta");
    const resto = todas.filter((v) => !pend.includes(v) && !prox.includes(v) && !prop.includes(v) && !porMarcar.includes(v) && !conSeguimiento.includes(v)).reverse().slice(0, 30);
    const Tarjeta = ({ v }: { v: Visita }) => {
      const p = quien.get(v.user_id);
      const mismaHora = todas.filter((x) => x.estado === "aprobada" && x.fecha === v.fecha && x.hora === v.hora && x.id !== v.id);
      const virtual = esVirtual(v);
      const ocupados = new Set(mismaHora.map((x) => x.encargado_id).filter(Boolean) as string[]);
      // Una sola agenda: virtual → el educador elegido no puede tener otra cosa aprobada; presencial → cupo de la oficina.
      const lleno = virtual ? (v.educador_id && ocupados.has(v.educador_id) ? cupo : 0) : mismaHora.filter((x) => !esVirtual(x)).length;
      const wa = whatsapp(p?.telefono);
      const texto = "Hola " + (p?.nombre || "").split(" ")[0] + ", tu " + (virtual ? "reunión virtual" : "visita a la oficina") + " quedó " + (v.estado === "aprobada" ? "aprobada" : "rechazada") + ": " + fechaLarga(v.fecha) + " a las " + horaCorta(v.hora) + "." + (v.estado === "aprobada" && v.encargado_nombre ? (virtual ? " Con " : " Te va a recibir ") + v.encargado_nombre + "." : "") + (v.estado === "aprobada" && virtual && v.enlace_meet ? " Enlace: " + v.enlace_meet : "") + (v.nota ? " " + v.nota : "");
      return (
        <div className="ses" style={{ flexWrap: "wrap", gap: 10 }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <b>{p?.nombre || p?.email || "—"}</b>
            <small className="mu" style={{ display: "block" }}>{p?.email}{p?.telefono ? " · " + p.telefono : ""}</small>
            <small style={{ display: "block" }}><b>{cap(fechaLarga(v.fecha))} · {horaCorta(v.hora)}</b> · {v.tema} · <span className="pill">{virtual ? "💻 Virtual" : "🏢 Oficina"}</span></small>
            {virtual && v.estado !== "rechazada" && v.estado !== "cancelada" && <small style={{ display: "block" }}>Con: <b>{v.encargado_nombre || "—"}</b>{v.estado === "aprobada" && v.enlace_meet ? <> · <a href={v.enlace_meet} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ac)" }}>enlace de la reunión</a></> : null}</small>}
            {v.estado === "pendiente" && lleno >= cupo && <small style={{ display: "block", color: "var(--co)" }}>{virtual ? "Ese educador ya está ocupado en ese horario (otra visita o reunión aprobada)." : "Ese horario ya está ocupado por otra visita aprobada."}</small>}
            {v.estado === "propuesta" && v.propuesta_fecha && <small style={{ display: "block" }}>Propuesto: <b>{cap(fechaLarga(v.propuesta_fecha))} · {horaCorta(v.propuesta_hora ?? "")}</b> · recibe: <b>{v.encargado_nombre}</b> · esperando que la persona acepte</small>}
            {v.estado === "aprobada" && !virtual && <small style={{ display: "block" }}>Recibe: <b>{v.encargado_nombre || "sin asignar"}</b></small>}
            {v.detalle && <small className="mu" style={{ display: "block", whiteSpace: "pre-wrap" }}>{v.detalle}</small>}
            {v.estado !== "pendiente" && <small className="mu" style={{ display: "block" }}>{ETIQ[v.estado]}{v.nota ? " · " + v.nota : ""}</small>}
            {v.resultado && <small style={{ display: "block", color: v.resultado === "atendida" ? "var(--ac)" : "var(--co)" }}><b>{v.resultado === "atendida" ? "✓ Atendida" : "✕ No asistió"}</b>{seg.get(v.id)?.pendiente ? " · seguimiento pendiente" : ""}</small>}
            {seg.get(v.id)?.nota && <small style={{ display: "block", whiteSpace: "pre-wrap" }}><span className="mu">Nota del equipo (la persona no la ve):</span> {seg.get(v.id)?.nota}</small>}
            {v.resena_estrellas && <small style={{ display: "block" }}><span style={{ color: "var(--go)" }}>{estrellas(v.resena_estrellas)}</span>{v.resena_texto ? " “" + v.resena_texto + "”" : ""}</small>}
          </div>
          {v.estado === "aprobada" && v.fecha <= hoy && (
            <form action={marcarResultado} style={{ flexBasis: "100%", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input type="hidden" name="id" value={v.id} />
              {seg.has(v.id) && <input type="hidden" name="pendiente_visto" value="1" />}
              <input name="nota" placeholder="Nota de la visita (solo el equipo)" maxLength={600} defaultValue={seg.get(v.id)?.nota ?? ""} style={{ flex: 1, minWidth: 220 }} />
              <label className="ck" style={{ margin: 0 }}><input type="checkbox" name="pendiente" defaultChecked={!!seg.get(v.id)?.pendiente} /> Dar seguimiento</label>
              <button className={v.resultado === "atendida" ? "btn s" : "btn g s"} name="resultado" value="atendida">✓ Atendida</button>
              <button className={v.resultado === "no_asistio" ? "btn s" : "btn g s"} name="resultado" value="no_asistio">✕ No asistió</button>
            </form>
          )}
          {(v.estado === "pendiente" || (v.estado === "aprobada" && v.fecha > hoy) || v.estado === "propuesta") && (
            <form action={revisarVisita} style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <input type="hidden" name="id" value={v.id} />
              <input name="nota" placeholder="Nota para la persona (opcional)" maxLength={200} style={{ width: 200 }} defaultValue={v.nota} />
              {v.estado === "pendiente" && lleno < cupo && (
                <>
                  {virtual ? (
                    <input name="enlace" type="url" placeholder="Enlace de Google Meet (https://…)" required style={{ width: 250 }} aria-label="Enlace de la reunión" />
                  ) : (
                    <select name="encargado" defaultValue="" style={{ width: 190 }} aria-label="Quién recibe a la persona">
                      <option value="" disabled>Quién la recibe…</option>
                      {admins.map((a) => <option key={a.id} value={a.id} disabled={ocupados.has(a.id)}>{a.nombre}{ocupados.has(a.id) ? " · ocupado" : ""}</option>)}
                    </select>
                  )}
                  <button className="btn s" name="decision" value="aprobar">Aprobar</button>
                </>
              )}
              <button className="btn g s" name="decision" value="rechazar">{v.estado === "aprobada" ? "Anular" : v.estado === "propuesta" ? "Retirar propuesta" : "Rechazar"}</button>
              {v.estado === "aprobada" && wa && <a className="btn sd s" href={"https://wa.me/" + wa + "?text=" + encodeURIComponent(texto)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            </form>
          )}
          {v.estado === "pendiente" && (
            <details style={{ flexBasis: "100%" }}>
              <summary className="mu" style={{ cursor: "pointer" }}>Proponer otro horario…</summary>
              <form action={proponerHorario} style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
                <input type="hidden" name="id" value={v.id} />
                <select name="fecha" defaultValue={v.fecha} aria-label="Nuevo día" required>
                  {proximosDias(hoy).map((f) => <option key={f} value={f}>{cap(fechaLarga(f))}</option>)}
                </select>
                <select name="hora" defaultValue="" aria-label="Nuevo horario" required>
                  <option value="" disabled>Nuevo horario…</option>
                  {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
                <select name="encargado" defaultValue="" aria-label="Quién la recibe" required>
                  <option value="" disabled>Quién la recibe…</option>
                  {admins.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </select>
                {virtual && <input name="enlace" type="url" placeholder="Enlace de Google Meet (https://…)" required style={{ width: 240 }} aria-label="Enlace de la reunión" />}
                <input name="nota" placeholder="Mensaje para la persona (opcional)" maxLength={200} style={{ width: 220 }} />
                <button className="btn s">Enviar propuesta</button>
              </form>
              <small className="mu">Si el encargado ya tiene otra visita o reunión aprobada a esa hora, no se podrá proponer. La persona debe aceptarlo para que quede aprobada.</small>
            </details>
          )}
        </div>
      );
    };
    return (
      <>
        <h1>Visitas y reuniones virtuales</h1>
        <p className="sub">Solicitudes de los miembros VIP, en una sola agenda. Miércoles, jueves y viernes de 8:00 a 17:00. Oficina: una sola persona por horario, y debes elegir quién la recibe. Virtual: la persona elige al educador y tú pegas el enlace de Google Meet al aprobar. Una vez aprobada, ese educador queda ocupado a esa hora (sea visita o reunión). Al aprobar o rechazar, la persona recibe el aviso en sus notificaciones.</p>
        {msgs}
        <section className="box">
          <h2>Por aprobar ({pend.length})</h2>
          {pend.length === 0 ? <p className="mu">No hay solicitudes pendientes.</p> : pend.map((v) => <Tarjeta key={v.id} v={v} />)}
        </section>
        {prop.length > 0 && (
          <section className="box">
            <h2>Esperando respuesta de la persona ({prop.length})</h2>
            {prop.map((v) => <Tarjeta key={v.id} v={v} />)}
          </section>
        )}
        {porMarcar.length > 0 && (
          <section className="box" style={{ borderColor: "var(--go)" }}>
            <h2>Por marcar: ¿vino la persona? ({porMarcar.length})</h2>
            <p className="mu">Visitas que ya pasaron. Marca si fue atendida o no asistió, y deja una nota si hace falta.</p>
            {porMarcar.map((v) => <Tarjeta key={v.id} v={v} />)}
          </section>
        )}
        {conSeguimiento.length > 0 && (
          <section className="box" style={{ borderColor: "var(--co)" }}>
            <h2>Seguimiento pendiente ({conSeguimiento.length})</h2>
            <p className="mu">Quita la marca “Dar seguimiento” cuando ya lo hayas resuelto y guarda.</p>
            {conSeguimiento.map((v) => <Tarjeta key={v.id} v={v} />)}
          </section>
        )}
        <section className="box">
          <h2>Próximas visitas y reuniones aprobadas ({prox.length})</h2>
          {prox.length === 0 ? <p className="mu">Todavía no hay visitas aprobadas.</p> : prox.map((v) => <Tarjeta key={v.id} v={v} />)}
        </section>
        {resto.length > 0 && (
          <section className="box">
            <h2>Historial</h2>
            {resto.map((v) => <Tarjeta key={v.id} v={v} />)}
          </section>
        )}
      </>
    );
  }

  // ---------- Miembro VIP ----------
  const [rMis, rOc, rEdu, rEduOc] = await Promise.all([
    sb.from("visitas").select("*").eq("user_id", perfil.id).order("fecha", { ascending: false }).limit(20),
    sb.rpc("visitas_ocupadas"),
    sb.rpc("visitas_educadores"), // sin la migración 0080 vienen con error y se ocultan las reuniones virtuales
    sb.rpc("visitas_educadores_ocupados"),
  ]);
  const educadores = rEdu.error ? [] : ((rEdu.data ?? []) as { id: string; nombre: string }[]);
  const ocupadasEdu = ((rEduOc.data ?? []) as { fecha: string; hora: string; educador_id: string }[]).map((o) => o.fecha + " " + horaCorta(o.hora) + " " + o.educador_id);
  const virtualTab = searchParams.m === "virtual" && educadores.length > 0;
  const faltaMigracion = !!rMis.error;
  const mis = (rMis.data ?? []) as Visita[];
  const activa = mis.find((v) => (v.estado === "pendiente" || v.estado === "aprobada" || v.estado === "propuesta") && visitaVigente(v.fecha, v.hora));
  // Resultado de la última solicitud revisada: se muestra arriba, bien visible (aprobada o rechazada).
  const ultima = mis.find((v) => v.estado === "rechazada" && v.revisado_at && Date.now() - new Date(v.revisado_at).getTime() < 14 * 86400000);
  const rechazadaReciente = !activa && ultima && mis[0]?.id === ultima.id ? ultima : undefined;
  const ocupadas = ((rOc.data ?? []) as { fecha: string; hora: string }[]).map((o) => o.fecha + " " + horaCorta(o.hora));
  const fechas = proximosDias(hoy).map((f) => ({ v: f, t: cap(fechaLarga(f)) }));
  return (
    <>
      <h1>Agendar visita</h1>
      <p className="sub">Visita nuestras oficinas o reúnete de forma virtual con uno de nuestros educadores para resolver tus dudas, cargar brokers, configurar MetaTrader o revisar cualquier pregunta sobre la estrategia. Atendemos los <b>miércoles, jueves y viernes de 8:00 a 17:00</b> y cada solicitud se confirma manualmente.</p>
      {msgs}
      {activa?.estado === "aprobada" && (
        <section className="box" style={{ borderColor: "var(--go)" }}>
          <div className="tag" style={{ marginTop: 0 }}>✓ Tu solicitud fue aprobada</div>
          {esVirtual(activa) ? (
            <>
              <p style={{ margin: "6px 0 0" }}><b>{cap(fechaLarga(activa.fecha))} · {horaCorta(activa.hora)}</b>. Reunión virtual{activa.encargado_nombre ? " con " + activa.encargado_nombre : ""}.{activa.nota ? " " + activa.nota : ""}</p>
              {activa.enlace_meet && <p style={{ margin: "10px 0 0" }}><a className="btn s" href={activa.enlace_meet} target="_blank" rel="noopener noreferrer">Unirme a la reunión (Google Meet)</a></p>}
            </>
          ) : (
            <p style={{ margin: "6px 0 0" }}><b>{cap(fechaLarga(activa.fecha))} · {horaCorta(activa.hora)}</b>. Te esperamos en la oficina.{activa.encargado_nombre ? " Te recibe " + activa.encargado_nombre + "." : ""}{activa.nota ? " " + activa.nota : ""}</p>
          )}
        </section>
      )}
      {activa?.estado === "propuesta" && activa.propuesta_fecha && (
        <section className="box" style={{ borderColor: "var(--go)" }}>
          <div className="tag" style={{ marginTop: 0 }}>Te propusieron otro horario</div>
          <p style={{ margin: "6px 0 0" }}>No podemos atenderte el <b>{fechaLarga(activa.fecha)} a las {horaCorta(activa.hora)}</b>. Te proponemos: <b>{cap(fechaLarga(activa.propuesta_fecha))} · {horaCorta(activa.propuesta_hora ?? "")}</b>{activa.encargado_nombre ? ", te recibe " + activa.encargado_nombre : ""}.{activa.nota ? " " + activa.nota : ""}</p>
          <form action={responderPropuesta} style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <input type="hidden" name="id" value={activa.id} />
            <button className="btn s" name="decision" value="aceptar">Aceptar nuevo horario</button>
            <button className="btn g s" name="decision" value="rechazar">No me sirve</button>
          </form>
        </section>
      )}
      {rechazadaReciente && <section className="box" style={{ borderColor: "var(--co)" }}><div className="tag" style={{ marginTop: 0, color: "var(--co)" }}>✕ Tu solicitud no pudo aprobarse</div><p style={{ margin: "6px 0 0" }}><b>{cap(fechaLarga(rechazadaReciente.fecha))} · {horaCorta(rechazadaReciente.hora)}</b>.{rechazadaReciente.nota ? " " + rechazadaReciente.nota : " Puedes elegir otro horario abajo."}</p></section>}
      {faltaMigracion ? (
        <section className="box"><p className="mu">Esta función todavía no está disponible.</p></section>
      ) : activa ? (
        <section className="box">
          <div className="tag">{ETIQ[activa.estado]} · {esVirtual(activa) ? "Reunión virtual" : "Visita a la oficina"}</div>
          <h2>{cap(fechaLarga(activa.fecha))} · {horaCorta(activa.hora)}</h2>
          {esVirtual(activa) && activa.encargado_nombre && <p className="mu">Con {activa.encargado_nombre}</p>}
          <p className="mu">Tema: {activa.tema}{activa.detalle ? " — " + activa.detalle : ""}</p>
          {activa.estado === "propuesta" && <p className="mu">Tienes una propuesta de nuevo horario arriba: acéptala o recházala.</p>}
          {activa.estado === "pendiente" && <p className="mu">Estamos revisando tu solicitud. Apenas la aprobemos (o no), lo verás aquí arriba y en el menú “Agendar visita”.</p>}
          <form action={cancelarVisita}><input type="hidden" name="id" value={activa.id} /><button className="btn g s">Cancelar esta visita</button></form>
        </section>
      ) : (
        <section className="box">
          <h2>Elige tu horario</h2>
          {educadores.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              <Link className={virtualTab ? "btn g s" : "btn s"} href="/visitas">🏢 En la oficina</Link>
              <Link className={virtualTab ? "btn s" : "btn g s"} href="/visitas?m=virtual">💻 Reunión virtual</Link>
            </div>
          )}
          {virtualTab && <p className="mu">Elige con qué educador quieres reunirte. Si ya tiene otra visita o reunión aprobada a esa hora, el horario aparece como ocupado. Cuando se apruebe, aquí verás el enlace de Google Meet.</p>}
          <FormVisita key={virtualTab ? "v" : "p"} action={agendarVisita} fechas={fechas} horas={HORAS} temas={TEMAS} ocupadas={ocupadas} virtual={virtualTab} educadores={educadores} ocupadasEdu={ocupadasEdu} />
        </section>
      )}
      {mis.filter((v) => v !== activa).length > 0 && (
        <section className="box">
          <h2>Tus visitas anteriores</h2>
          {mis.filter((v) => v !== activa).map((v) => (
            <div key={v.id} className="ses" style={{ display: "block", padding: "10px 0" }}>
              <b>{cap(fechaLarga(v.fecha))} · {horaCorta(v.hora)}</b>
              <small className="mu" style={{ display: "block" }}>{esVirtual(v) ? "Reunión virtual · " : ""}{v.tema} · {v.resultado === "atendida" ? "Atendida" : v.resultado === "no_asistio" ? "No asististe" : ETIQ[v.estado]}{v.nota ? " · " + v.nota : ""}</small>
              {v.resultado === "atendida" && v.resena_estrellas && <small style={{ display: "block", marginTop: 4 }}><span style={{ color: "var(--go)" }}>{estrellas(v.resena_estrellas)}</span> Tu opinión{v.resena_texto ? ": “" + v.resena_texto + "”" : ""}</small>}
              {v.resultado === "atendida" && !v.resena_estrellas && (
                <form action={resenarVisita} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
                  <input type="hidden" name="id" value={v.id} />
                  <span className="mu" style={{ width: "100%" }}>¿Te ayudó la visita? Cuéntanos brevemente.</span>
                  <select name="estrellas" defaultValue="" required style={{ width: "auto" }} aria-label="Calificación">
                    <option value="" disabled>Calificación…</option>
                    <option value="5">★★★★★ Excelente</option><option value="4">★★★★☆ Muy buena</option><option value="3">★★★☆☆ Buena</option><option value="2">★★☆☆☆ Regular</option><option value="1">★☆☆☆☆ No me ayudó</option>
                  </select>
                  <input name="texto" placeholder="¿Qué te pareció? (opcional)" maxLength={500} style={{ flex: 1, minWidth: 200 }} />
                  <button className="btn s">Enviar opinión</button>
                </form>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
