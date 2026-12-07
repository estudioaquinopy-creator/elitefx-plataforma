"use client";
import { useRef, useState, type KeyboardEvent } from "react";
import { buscarMencionables } from "@/app/(app)/comunidad/actions";

const EMOJIS = ["😀", "😂", "😍", "🔥", "💪", "🎯", "📈", "📉", "💰", "🚀", "✅", "👏", "🙌", "👍", "🤔", "😎", "🏆", "⚡"];

// Cuadro de texto con selector de emoticones desplegable (compacto).
export default function CajaTexto({ name, rows = 3, placeholder, required = false, maxLength = 2000, autoFocus = false, defaultValue }: { name: string; rows?: number; placeholder?: string; required?: boolean; maxLength?: number; autoFocus?: boolean; defaultValue?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [emo, setEmo] = useState(false);
  const [sug, setSug] = useState<{ id: string; nombre: string; educador: boolean }[]>([]);
  const seq = useRef(0);
  // Al escribir "@nombre" sugiere educadores y miembros para mencionar.
  async function alEscribir() {
    const t = ref.current; if (!t) return;
    const pos = t.selectionStart ?? t.value.length;
    const m = /(?:^|\s)@([\p{L}'.-]{1,}(?: [\p{L}'.-]*)?)$/u.exec(t.value.slice(0, pos));
    const n = ++seq.current;
    if (!m) { setSug([]); return; }
    try {
      const r = await buscarMencionables(m[1]);
      if (n === seq.current) setSug(r);
    } catch { if (n === seq.current) setSug([]); }
  }
  function mencionar(nombre: string) {
    const t = ref.current; if (!t) return;
    const pos = t.selectionStart ?? t.value.length;
    const antes = t.value.slice(0, pos).replace(/@[^@]*$/, "@" + nombre + " ");
    t.value = antes + t.value.slice(pos);
    t.focus(); t.selectionStart = t.selectionEnd = antes.length;
    setSug([]);
  }
  function poner(e: string) {
    const t = ref.current; if (!t) return;
    const a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? a;
    t.value = t.value.slice(0, a) + e + t.value.slice(b);
    t.focus(); t.selectionStart = t.selectionEnd = a + e.length;
  }
  // Formato estilo WhatsApp: envuelve lo seleccionado con la marca (*negrita*, _cursiva_, ~tachado~, `código`); sin selección deja la marca doble y el cursor en medio.
  function envolver(m: string) {
    const t = ref.current; if (!t) return;
    const a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? a;
    const sel = t.value.slice(a, b);
    const nucleo = sel.trim();
    if (!nucleo) {
      t.value = t.value.slice(0, a) + m + m + t.value.slice(b);
      t.focus(); t.selectionStart = t.selectionEnd = a + m.length;
      return;
    }
    const ini = a + sel.indexOf(nucleo), fin = ini + nucleo.length;
    t.value = t.value.slice(0, ini) + m + nucleo + m + t.value.slice(fin);
    t.focus(); t.selectionStart = ini + m.length; t.selectionEnd = fin + m.length;
  }
  function alTeclear(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "b") { e.preventDefault(); envolver("*"); }
    else if (k === "i") { e.preventDefault(); envolver("_"); }
  }
  return (
    <div className="cajat">
      <textarea ref={ref} name={name} rows={rows} placeholder={placeholder} required={required} maxLength={maxLength} autoFocus={autoFocus} defaultValue={defaultValue} onInput={alEscribir} onKeyDown={alTeclear} />
      <button type="button" className="emot" onClick={() => setEmo(!emo)} aria-label="Emoticones" aria-expanded={emo}>😊</button>
      {sug.length > 0 && (
        <div className="menc" role="listbox" aria-label="Mencionar">
          {sug.map((u) => <button type="button" key={u.id} onMouseDown={(e) => { e.preventDefault(); mencionar(u.nombre); }}>{u.nombre}{u.educador && <small> · Educador</small>}</button>)}
        </div>
      )}
      {emo && (
        <div className="emo" aria-label="Emoticones y formato">
          <button type="button" onClick={() => envolver("*")} aria-label="Negrita" title="Negrita (*texto*)" style={{ fontSize: 15, fontWeight: 800 }}>B</button>
          <button type="button" onClick={() => envolver("_")} aria-label="Cursiva" title="Cursiva (_texto_)" style={{ fontSize: 15, fontStyle: "italic", fontWeight: 600 }}>I</button>
          <button type="button" onClick={() => envolver("~")} aria-label="Tachado" title="Tachado (~texto~)" style={{ fontSize: 15, textDecoration: "line-through", fontWeight: 600 }}>S</button>
          <button type="button" onClick={() => envolver("`")} aria-label="Código" title="Código (`texto`)" style={{ fontSize: 14, fontFamily: "monospace", fontWeight: 600 }}>{"</>"}</button>
          <small style={{ flexBasis: "100%", opacity: 0.65, margin: "0 4px 2px" }}>Como en WhatsApp: *negrita* · _cursiva_ · ~tachado~ · `código` · «- » lista · «&gt; » cita</small>
          {EMOJIS.map((e) => <button type="button" key={e} onClick={() => poner(e)} aria-label={"Insertar " + e}>{e}</button>)}
        </div>
      )}
    </div>
  );
}
