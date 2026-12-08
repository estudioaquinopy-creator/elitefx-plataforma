"use client";
import { useState, type ReactNode } from "react";
import CajaTexto from "./CajaTexto";
import BotonEnvio from "./BotonEnvio";
import SelectorImagenes from "./SelectorImagenes";

type Op = { value: string; label: string };

// Compositor de publicaciones al estilo Skool: barra simple que se despliega al tocarla.
// "inicial": duda sobre una lección (se abre ya desplegado, con el título puesto y la etiqueta de la lección).
export default function Compositor({ action, opciones, iniciales, inicial, exnessVerificado }: { action: (f: FormData) => void | Promise<void>; opciones: Op[]; iniciales: ReactNode; inicial?: { titulo: string; leccionId: string; etiqueta: string }; exnessVerificado?: boolean }) {
  const [abierto, setAbierto] = useState(!!inicial);
  const canalInicial = opciones.find((o) => o.value === "preguntas") ? "preguntas" : opciones[0].value;
  const [canal, setCanal] = useState(canalInicial);
  if (!abierto) {
    return (
      <button type="button" className="comp-bar" onClick={() => setAbierto(true)}>
        <span className="av2 s">{iniciales}</span>
        <span>Escribe algo para la comunidad…</span>
      </button>
    );
  }
  return (
    <form action={action} className="comp">
      {inicial && <input type="hidden" name="leccion_id" value={inicial.leccionId} />}
      {inicial && <small className="mu" style={{ display: "block", marginBottom: 6 }}>📚 Duda sobre la lección: {inicial.etiqueta}</small>}
      <input name="titulo" className="comp-t" placeholder="Título (opcional)" maxLength={140} defaultValue={inicial?.titulo} />
      <CajaTexto name="cuerpo" rows={3} placeholder={inicial ? "Escribe tu duda sobre esta lección con el mayor detalle posible… (si es urgente, escribe #ayuda y el equipo recibe un aviso)" : "¿Qué quieres compartir? Tu resultado, una duda… (si es urgente, escribe #ayuda en una pregunta y el equipo recibe un aviso)"} autoFocus />
      {exnessVerificado && canal === "resultados" && (
        <label className="mu" style={{ display: "flex", gap: 8, alignItems: "flex-start", margin: "8px 2px 0", fontSize: 13, lineHeight: 1.35 }}>
          <input type="checkbox" name="exness" value="1" style={{ marginTop: 3 }} />
          <span>✅ La captura es de mi cuenta de Exness (adjúntala): suma <b>+5 puntos</b> cuando el equipo la confirme.</span>
        </label>
      )}
      <div className="comp-f">
        <SelectorImagenes />
        <select name="canal" value={canal} onChange={(e) => setCanal(e.target.value)} aria-label="Etiqueta">
          {opciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <span style={{ flex: 1 }} />
        <button type="button" className="comp-c" onClick={() => setAbierto(false)}>Cancelar</button>
        <BotonEnvio className="btn s comp-p" enviando="Publicando…">Publicar</BotonEnvio>
      </div>
    </form>
  );
}
