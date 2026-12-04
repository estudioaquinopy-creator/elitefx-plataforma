import Link from "next/link";
import { perfilActual } from "@/lib/sesion";
import { createClient } from "@/lib/supabase/server";
import { leerAjustes } from "@/lib/ajustes";
import { guardarTextos } from "../ajustes-actions";

export const dynamic = "force-dynamic";

// El único broker es Exness (enlace de afiliado). Los demás brokers y el registro de cuentas se quitaron (diciembre de 2026).
const EXNESS_URL = "https://one.toexness.com/boarding/sign-up/824658/a/qxn85442w6?lng=es";

export default async function Aliados() {
  const perfil = await perfilActual();
  const admin = perfil.rol === "admin";
  const aj = await leerAjustes();

  // Tutoriales del broker: se buscan en Tutoriales por el título (crear/abrir cuenta, depositar, retirar), mejor si están en la categoría "Broker".
  const { data: tuts } = await createClient().from("tutoriales").select("id, titulo, categoria").order("created_at", { ascending: false });
  const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const lista = ((tuts ?? []) as { id: string; titulo: string; categoria: string }[]).map((t) => ({ ...t, n: sinTildes(t.titulo), esBroker: sinTildes(t.categoria).includes("broker") }));
  const buscar = (re: RegExp) => lista.find((t) => t.esBroker && re.test(t.n)) ?? lista.find((t) => re.test(t.n));
  const guias = [
    { texto: "Cómo crear tu cuenta", t: buscar(/crear|abrir|registr/) },
    { texto: "Cómo depositar", t: buscar(/deposit/) },
    { texto: "Cómo retirar", t: buscar(/retir/) },
  ];

  return (
    <>
      <h1>Broker recomendado</h1>
      <p className="sub">Abre tu cuenta con Exness usando nuestro enlace y te acompañamos con soporte personalizado.</p>

      {admin && (
        <details className="box adm">
          <summary>Texto legal (divulgación)</summary>
          <form action={guardarTextos} className="fm">
            <input type="hidden" name="ruta" value="/aliados" />
            <label>Texto legal<textarea name="aliados_legal" rows={8} defaultValue={aj.aliados_legal ?? ""} /></label>
            <button className="btn s">Guardar</button>
          </form>
        </details>
      )}

      <div className="cols">
        <div>
          <section className="box dest">
            <div className="hd"><h2>Exness</h2><span className="pill rec">★ Recomendado</span></div>
            <p className="mu">Abre tu cuenta de trading con Exness a través de nuestro enlace.</p>
            <a className="btn sd" href={EXNESS_URL} target="_blank" rel="noopener noreferrer">Abrir cuenta en Exness</a>
            <div style={{ marginTop: 16 }}>
              <div className="tag">Tutoriales del broker</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                {guias.map((g) => g.t
                  ? <Link key={g.texto} className="btn g s" href={"/tutoriales?v=" + g.t.id}>▶ {g.texto}</Link>
                  : <span key={g.texto} className="btn g s" style={{ opacity: 0.5, cursor: "default" }} title="Próximamente">{g.texto} · próximamente</span>)}
              </div>
              {admin && guias.some((g) => !g.t) && <small className="mu" style={{ display: "block", marginTop: 8 }}>Para activar los botones que faltan, sube el video en Tutoriales (categoría "Broker") con un título que incluya "crear cuenta", "depositar" o "retirar".</small>}
            </div>
          </section>
          {aj.aliados_legal && <p className="note" style={{ lineHeight: 1.55 }}>{aj.aliados_legal}</p>}
        </div>
        <div>
          <section className="box">
            <div className="hd"><h2>Tus primeros pasos</h2></div>
            {["Abre y verifica tu cuenta con nuestro enlace", "Realiza tu primer depósito", "Empieza a operar con la fórmula"].map((t, i) => (
              <div key={i} className="ses" style={{ flexWrap: "nowrap", alignItems: "center" }}><div className="dt" style={{ flexShrink: 0 }}>{i + 1}</div><div style={{ flex: 1, minWidth: 0 }}><b>{t}</b></div></div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
