import Link from "next/link";
import { perfilActual } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { WHATSAPP_VENTAS } from "@/lib/sorpresa";
import { EXNESS_URL } from "@/lib/exness";
import { COPY_INICIO } from "@/lib/copyTrading";
import CuentaCopy from "@/components/CuentaCopy";

export const dynamic = "force-dynamic";

// Copy trading: anuncio con fecha de inicio y tres modos. Las cifras son OBJETIVOS (no garantizados); el riesgo asumido es el que el dueño indicó para cada modo.
// Botón de WhatsApp (mismo número de ventas; el enlace con wa.me/WHATSAPP_VENTAS también cuenta como Lead en Meta y GA).
const WA = (modo?: string) => `https://wa.me/${WHATSAPP_VENTAS}?text=${encodeURIComponent(modo ? `Hola, quiero más información sobre el copy trading (${modo.toLowerCase()}).` : "Hola, quiero más información sobre el copy trading.")}`;
const MODOS = [
  { nombre: "Modo agresivo", desde: "US$ 100", rend: "70 % a 100 %", riesgo: "70 % a 100 %", nota: "Mayor potencial de ganancia y también el mayor riesgo para tu cuenta." },
  { nombre: "Modo intermedio", desde: "US$ 500", rend: "30 % a 50 %", riesgo: "30 % a 50 %", nota: "Un equilibrio entre rentabilidad y riesgo." },
  { nombre: "Modo conservador", desde: "US$ 1.500", rend: "5 % a 10 %", riesgo: "5 % a 10 %", nota: "El perfil más prudente: el menor riesgo que estamos dispuestos a asumir." },
];

export default async function CopyTrading() {
  const perfil = await perfilActual();
  // Tutorial "¿Qué es el copy trading?": se busca en Tutoriales por el título (que incluya "copy").
  const { data: tuts } = await createClient().from("tutoriales").select("id, titulo").order("created_at", { ascending: false });
  const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const tutorial = ((tuts ?? []) as { id: string; titulo: string }[]).find((t) => /copy/.test(sinTildes(t.titulo)));
  return (
    <>
      <h1>Copy trading</h1>
      <section className="box" style={{ textAlign: "center", padding: "28px 20px", maxWidth: 640, margin: "0 auto 18px" }}>
        <span className="pill" style={{ display: "inline-block", marginBottom: 8 }}>Falta para el inicio</span>
        <CuentaCopy inicio={COPY_INICIO} />
      </section>

      <section className="box" style={{ maxWidth: 960, margin: "0 auto 18px", padding: "22px 20px" }}>
        <h2 style={{ margin: "0 0 8px" }}>¿Qué es el copy trading?</h2>
        <p className="mu" style={{ margin: "0 0 14px", lineHeight: 1.6 }}>Mira el tutorial para entender cómo funciona antes de empezar.</p>
        <Link className="btn g" href={tutorial ? "/tutoriales?v=" + tutorial.id : "/tutoriales"} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>▶ Ver el tutorial</Link>
        {perfil.rol === "admin" && !tutorial && <small className="mu" style={{ display: "block", marginTop: 8 }}>Para activar este botón, sube el video en Tutoriales con un título que incluya "copy trading".</small>}
      </section>

      <section className="box" style={{ maxWidth: 960, margin: "0 auto 18px", padding: "22px 20px" }}>
        <h2 style={{ margin: "0 0 12px" }}>Cómo participar</h2>
        <p style={{ margin: "0 0 6px" }}><b>Paso 1 · Cuenta de Exness verificada con nuestro enlace de referido.</b></p>
        <p className="mu" style={{ margin: "0 0 14px", lineHeight: 1.6 }}>Es el requisito principal para participar del copy trading: necesitas tener una cuenta de Exness, creada con nuestro enlace de referido y con la verificación de identidad completa.</p>
        <a className="btn" href={EXNESS_URL} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#FFD400", backgroundImage: "none", color: "#111", fontWeight: 800, boxShadow: "0 4px 14px rgba(255,212,0,.35)" }}>Abrir cuenta en Exness</a>
        <p className="mu" style={{ margin: "14px 0 0" }}>Los siguientes pasos los iremos agregando aquí.</p>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14, maxWidth: 960, margin: "0 auto" }}>
        {MODOS.map((m) => (
          <section key={m.nombre} className="box" style={{ padding: "22px 18px", textAlign: "center" }}>
            <h2 style={{ margin: "0 0 4px" }}>{m.nombre}</h2>
            <p className="mu" style={{ margin: "0 0 14px" }}>Desde</p>
            <p style={{ margin: "0 0 16px", fontSize: 30, fontWeight: 800 }}>{m.desde}</p>
            <p className="mu" style={{ margin: 0 }}>Rendimiento promedio objetivo</p>
            <p style={{ margin: "2px 0 12px", fontSize: 20, fontWeight: 700 }}>{m.rend} mensual</p>
            <p className="mu" style={{ margin: 0 }}>Riesgo asumido en la cuenta</p>
            <p style={{ margin: "2px 0 14px", fontSize: 20, fontWeight: 700 }}>hasta {m.riesgo.split(" a ")[1]} mensual</p>
            <p className="mu" style={{ margin: "0 0 16px", lineHeight: 1.5, fontSize: 14 }}>{m.nota}</p>
            <a className="btn" href={WA(m.nombre)} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>Quiero más información</a>
          </section>
        ))}
      </div>

      <p className="mu" style={{ maxWidth: 960, margin: "18px auto 0", fontSize: 13, lineHeight: 1.5, textAlign: "center" }}>
        Los porcentajes son objetivos de referencia, no una promesa ni una garantía de resultados. Operar en los mercados implica riesgo y puedes perder parte o la totalidad del capital. Los resultados pasados no aseguran resultados futuros. Este contenido es informativo y no constituye una recomendación de inversión.
      </p>
    </>
  );
}
