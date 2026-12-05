import { perfilActual } from "@/lib/sesion";
import { WHATSAPP_VENTAS } from "@/lib/sorpresa";

export const dynamic = "force-dynamic";

// Copy trading: anuncio con fecha de inicio y tres modos. Las cifras son OBJETIVOS (no garantizados); el riesgo asumido es el que el dueño indicó para cada modo.
// Botón de WhatsApp (mismo número de ventas; el enlace con wa.me/WHATSAPP_VENTAS también cuenta como Lead en Meta y GA).
const WA = (modo?: string) => `https://wa.me/${WHATSAPP_VENTAS}?text=${encodeURIComponent(modo ? `Hola, quiero más información sobre el copy trading (${modo.toLowerCase()}).` : "Hola, quiero más información sobre el copy trading.")}`;
const INICIO = "Miércoles 9 de diciembre";
const MODOS = [
  { nombre: "Modo agresivo", desde: "US$ 100", rend: "70 % a 100 %", riesgo: "70 % a 100 %", nota: "Mayor potencial de ganancia y también el mayor riesgo para tu cuenta." },
  { nombre: "Modo intermedio", desde: "US$ 500", rend: "30 % a 50 %", riesgo: "30 % a 50 %", nota: "Un equilibrio entre rentabilidad y riesgo." },
  { nombre: "Modo conservador", desde: "US$ 1.500", rend: "5 % a 10 %", riesgo: "5 % a 10 %", nota: "El perfil más prudente: el menor riesgo que estamos dispuestos a asumir." },
];

export default async function CopyTrading() {
  await perfilActual();
  return (
    <>
      <h1>Copy trading</h1>
      <section className="box" style={{ textAlign: "center", padding: "36px 20px", maxWidth: 640, margin: "0 auto 18px" }}>
        <img src="/copy-trading.jpg" alt="Vista previa borrosa de una curva de resultados" style={{ width: "100%", height: "auto", borderRadius: 14, marginBottom: 20, display: "block" }} />
        <span className="pill" style={{ display: "inline-block", marginBottom: 14 }}>Inicia el {INICIO.toLowerCase()}</span>
        <h2 style={{ margin: "0 0 10px" }}>Estamos preparando el mejor servicio de copy trading</h2>
        <p className="mu" style={{ margin: 0, lineHeight: 1.6 }}>
          Muy pronto podrás copiar las operaciones de nuestro equipo directamente en tu cuenta. Arrancamos el <b>{INICIO}</b> con tres modos, según el capital con el que quieras empezar y el riesgo que quieras asumir.
        </p>
        <a className="btn" href={WA()} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 16 }}>Pedir información por WhatsApp</a>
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
            <a className="btn" href={WA(m.nombre)} target="_blank" rel="noopener noreferrer">Quiero más información</a>
          </section>
        ))}
      </div>

      <p className="mu" style={{ maxWidth: 960, margin: "18px auto 0", fontSize: 13, lineHeight: 1.5, textAlign: "center" }}>
        Los porcentajes son objetivos de referencia, no una promesa ni una garantía de resultados. Operar en los mercados implica riesgo y puedes perder parte o la totalidad del capital. Los resultados pasados no aseguran resultados futuros. Este contenido es informativo y no constituye una recomendación de inversión.
      </p>
    </>
  );
}
