import { Fragment, type CSSProperties, type ReactNode } from "react";

// Resalta las @menciones (@Nombre Apellido) dentro de un texto. Solo es visual: los avisos los genera la base de datos.
const RE = /(@\p{Lu}[\p{L}'.-]*(?:(?: (?:d[aeo]s?|del|la|los|las|van|von|di))? \p{Lu}[\p{L}'.-]*){0,2})/gu;
// Enlaces (solo http/https o www.): se resaltan SOLO en lo que escriben los administradores; en lo de los miembros siguen siendo texto plano.
const URL_RE = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;

// modo "activo": enlace en el que se puede tocar (dentro de la publicación abierta y en las respuestas).
// modo "resaltar": solo se ve resaltado, sin enlace (en la lista, donde tocar la tarjeta abre la publicación).
export type ModoEnlaces = "activo" | "resaltar";

function ConEnlaces({ texto, modo }: { texto: string; modo?: ModoEnlaces }) {
  if (!modo) return <>{texto}</>;
  return (
    <>
      {texto.split(URL_RE).map((t, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{t}</Fragment>;
        const m = t.match(/[.,;:!?)\]]+$/); // puntuación final que no es parte del enlace
        const cola = m ? m[0] : "";
        const url = cola ? t.slice(0, -cola.length) : t;
        const href = /^https?:\/\//i.test(url) ? url : "https://" + url;
        return (
          <Fragment key={i}>
            {modo === "activo"
              ? <a className="enlace-admin" href={href} target="_blank" rel="noopener noreferrer nofollow ugc">{url}</a>
              : <span className="enlace-admin">{url}</span>}
            {cola}
          </Fragment>
        );
      })}
    </>
  );
}

// Texto "hoja" (sin formato de WhatsApp): menciones y enlaces.
function Hoja({ texto, enlaces }: { texto: string; enlaces?: ModoEnlaces }) {
  const partes = texto.split(RE);
  return (
    <>
      {partes.map((t, i) => (i % 2 === 1 ? <b key={i} className="mencion">{t}</b> : <ConEnlaces key={i} texto={t} modo={enlaces} />))}
    </>
  );
}

// ───────── Formato estilo WhatsApp (sin migración; solo visual, el texto guardado no cambia) ─────────
// *negrita*  _cursiva_  ~tachado~  `código`  ```bloque de código```  > cita  - lista / * lista / 1. lista numerada
// Reglas como en WhatsApp: la marca de apertura va pegada al texto (sin espacio), no se mezcla con letras o números de
// afuera (2*3*4 y mi_variable_x no se formatean) y no cruza saltos de línea.
type Elemento = "b" | "i" | "s" | "code";
const MARCAS: { re: RegExp; el: Elemento }[] = [
  { re: /\*([^\s*](?:[^*\n]*[^\s*])?)\*/g, el: "b" },
  { re: /_([^\s_](?:[^_\n]*[^\s_])?)_/g, el: "i" },
  { re: /~([^\s~](?:[^~\n]*[^\s~])?)~/g, el: "s" },
  { re: /`([^`\n]+)`/g, el: "code" },
];
const ALNUM = /[\p{L}\p{N}]/u;

const ESTILO_CODIGO: CSSProperties = {
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  fontSize: "0.92em",
  background: "rgba(128,128,128,.2)",
  borderRadius: 4,
  padding: "1px 4px",
};
const ESTILO_BLOQUE_CODIGO: CSSProperties = {
  display: "block",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  fontSize: "0.92em",
  background: "rgba(128,128,128,.2)",
  borderRadius: 6,
  padding: "6px 8px",
  margin: "2px 0",
  overflowX: "auto",
};
const ESTILO_CITA: CSSProperties = {
  display: "block",
  borderLeft: "3px solid rgba(128,128,128,.55)",
  paddingLeft: 8,
  margin: "1px 0",
  opacity: 0.9,
};
const ESTILO_ITEM: CSSProperties = { display: "block", position: "relative", paddingLeft: "1.2em" };
const ESTILO_ITEM_NUM: CSSProperties = { display: "block", position: "relative", paddingLeft: "1.7em" };

type Hallazgo = { idx: number; len: number; contenido: string; el: Elemento };

// Busca la marca que aparece primero a partir de `desde`.
function siguienteMarca(s: string, desde: number): Hallazgo | null {
  let mejor: Hallazgo | null = null;
  for (const mk of MARCAS) {
    mk.re.lastIndex = desde;
    let m: RegExpExecArray | null = mk.re.exec(s);
    while (m !== null) {
      const ant = m.index > 0 ? s.charAt(m.index - 1) : "";
      const sig = s.charAt(m.index + m[0].length);
      const bordesOk = mk.el === "code" || ((!ant || !ALNUM.test(ant)) && (!sig || !ALNUM.test(sig)));
      if (bordesOk) {
        if (!mejor || m.index < mejor.idx) mejor = { idx: m.index, len: m[0].length, contenido: m[1], el: mk.el };
        break;
      }
      mk.re.lastIndex = m.index + 1;
      m = mk.re.exec(s);
    }
  }
  return mejor;
}

// Formato dentro de una línea (se anidan: *negrita _y cursiva_*).
function enLinea(s: string, enlaces?: ModoEnlaces): ReactNode[] {
  const out: ReactNode[] = [];
  let pos = 0;
  let k = 0;
  while (pos < s.length) {
    const h = siguienteMarca(s, pos);
    if (!h) {
      out.push(<Hoja key={k++} texto={s.slice(pos)} enlaces={enlaces} />);
      break;
    }
    if (h.idx > pos) out.push(<Hoja key={k++} texto={s.slice(pos, h.idx)} enlaces={enlaces} />);
    if (h.el === "code") out.push(<code key={k++} style={ESTILO_CODIGO}>{h.contenido}</code>);
    else if (h.el === "b") out.push(<b key={k++}>{enLinea(h.contenido, enlaces)}</b>);
    else if (h.el === "i") out.push(<i key={k++}>{enLinea(h.contenido, enlaces)}</i>);
    else out.push(<s key={k++}>{enLinea(h.contenido, enlaces)}</s>);
    pos = h.idx + h.len;
  }
  return out;
}

type Linea = { tipo: "p" | "cita" | "li" | "num"; txt: string; n?: string };

function clasificar(ln: string): Linea {
  let m = /^> (.*)$/.exec(ln);
  if (m) return { tipo: "cita", txt: m[1] };
  m = /^[-*•]\s+(\S.*)$/.exec(ln);
  if (m) return { tipo: "li", txt: m[1] };
  m = /^(\d{1,3})[.)]\s+(\S.*)$/.exec(ln);
  if (m) return { tipo: "num", txt: m[2], n: m[1] };
  return { tipo: "p", txt: ln };
}

function armar(texto: string, enlaces?: ModoEnlaces): ReactNode[] {
  const out: ReactNode[] = [];
  let k = 0;
  // Los bloques ```…``` salen primero (dentro no se aplica ningún formato).
  const trozos = texto.replace(/\r\n?/g, "\n").split(/```([\s\S]*?)```/);
  trozos.forEach((trozo, i) => {
    if (i % 2 === 1) {
      out.push(<span key={k++} style={ESTILO_BLOQUE_CODIGO}>{trozo.replace(/^\n/, "").replace(/\n$/, "")}</span>);
      return;
    }
    let t = trozo;
    if (i > 0) t = t.replace(/^\n/, "");
    if (i < trozos.length - 1) t = t.replace(/\n$/, "");
    if (t === "") return;
    const lineas = t.split("\n").map(clasificar);
    lineas.forEach((l, j) => {
      const sig = lineas[j + 1];
      if (l.tipo === "p") {
        out.push(<Fragment key={k++}>{enLinea(l.txt, enlaces)}</Fragment>);
        // Salto de línea solo entre líneas normales (las citas y listas ya son un bloque aparte).
        if (sig && (sig.tipo === "p" || l.txt === "")) out.push("\n");
      } else if (l.tipo === "cita") {
        out.push(<span key={k++} style={ESTILO_CITA}>{enLinea(l.txt, enlaces)}</span>);
      } else if (l.tipo === "li") {
        out.push(
          <span key={k++} style={ESTILO_ITEM}>
            <span style={{ position: "absolute", left: "0.2em" }}>•</span>
            {enLinea(l.txt, enlaces)}
          </span>
        );
      } else {
        out.push(
          <span key={k++} style={ESTILO_ITEM_NUM}>
            <span style={{ position: "absolute", left: 0 }}>{l.n}.</span>
            {enLinea(l.txt, enlaces)}
          </span>
        );
      }
    });
  });
  return out;
}

export default function TextoMenciones({ texto, enlaces }: { texto: string; enlaces?: ModoEnlaces }) {
  return <>{armar(texto, enlaces)}</>;
}
