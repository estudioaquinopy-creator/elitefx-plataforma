export const dynamic = "force-dynamic";

// Elite Forge: pantalla de intriga ("Próximamente"). Cuando estén el logo y los textos definitivos, se reemplazan aquí (logo en /public).
const CSS = `
.forge{max-width:720px;margin:24px auto 0;text-align:center;padding:56px 24px 52px;position:relative;overflow:hidden}
.forge .brasa{position:absolute;left:50%;top:34%;width:340px;height:340px;margin:-170px 0 0 -170px;border-radius:50%;background:radial-gradient(circle,rgba(255,170,40,.22),rgba(255,120,0,.07) 45%,transparent 70%);animation:forgep 3.4s ease-in-out infinite;pointer-events:none}
@keyframes forgep{50%{transform:scale(1.14);opacity:.65}}
.forge .marca{position:relative;display:inline-flex;align-items:center;justify-content:center;width:84px;height:84px;border-radius:22px;border:1px solid var(--bd);background:var(--sf2);margin-bottom:20px}
.forge .marca svg{color:#ffb020}
.forge h1{position:relative;margin:0 0 6px;font-size:36px;letter-spacing:.14em;text-transform:uppercase}
.forge .pill{position:relative;display:inline-block;margin:0 0 22px}
.forge .lema{position:relative;font-size:21px;font-weight:600;margin:0 0 10px}
.forge .txt{position:relative;max-width:460px;margin:0 auto;line-height:1.65}
.forge .rayas{position:relative;display:flex;justify-content:center;gap:6px;margin-top:30px}
.forge .rayas i{width:34px;height:3px;border-radius:2px;background:var(--bd)}
.forge .rayas i:first-child{background:#ffb020}
@media (max-width:760px){.forge{padding:40px 16px}.forge h1{font-size:28px}}
`;

export default function EliteForge() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section className="box forge">
        <div className="brasa" />
        <div className="marca" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z" />
          </svg>
        </div>
        <h1>Elite Forge</h1>
        <span className="pill">Próximamente</span>
        <p className="lema">Algo se está forjando.</p>
        <p className="mu txt">Estamos construyendo lo próximo de ELITE FX. Muy pronto sabrás de qué se trata.</p>
        <div className="rayas" aria-hidden="true"><i /><i /><i /></div>
      </section>
    </>
  );
}
