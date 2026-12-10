// Estilos del calendario minimalista: se incluyen solo en la página del calendario (no en globals.css).
export const CSS_CALENDARIO = `/* Calendario minimalista: sin cajas ni botones; la información completa aparece al tocar una sesión. */
.calmin.box{background:transparent;border:0;box-shadow:none;padding:0}
html body .calmin.box{padding:22px 26px!important}
@media (max-width:760px){html body .calmin.box{padding:16px 14px!important}}
.calmin .calnav{justify-content:center;gap:18px;font-size:15px;font-weight:600;margin-bottom:6px}
.calmin .leyenda{justify-content:center;gap:12px;font-size:11px;margin:0 0 18px;opacity:.8}
.calmin .leyenda i{width:8px;height:8px;border-radius:50%}
.calmin .sem{gap:0;border-top:1px solid var(--bd);grid-template-columns:repeat(7,minmax(0,1fr))}
.calmin .sdia{border:0;border-radius:0;background:transparent;box-shadow:none;min-height:150px;padding:14px 10px 10px;gap:6px;border-right:1px solid var(--bd)}
.calmin .sdia:last-child{border-right:0}
.calmin .sdh{border:0;padding:0 0 8px;flex-direction:column;align-items:flex-start;gap:0;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.calmin .sdh b{font-size:20px;font-weight:600;text-transform:none;letter-spacing:0}
.calmin .sdia.hoy{background:transparent;border-color:var(--bd)}
.calmin .sdia.hoy .sdh span::after{content:""}
.calmin .sdia.hoy .sdh b{color:var(--ac)}
.calmin .sv{opacity:.35;font-size:13px}
.calmin .sc{border:0;border-left:2px solid var(--c,var(--ac));border-radius:0 8px 8px 0;background:transparent;padding:4px 8px;gap:1px;transform:none;box-shadow:none;flex-direction:column;position:relative}
.calmin .sc:hover{background:var(--sf2);transform:none;box-shadow:none}
.calmin .sc .sh{font:600 12px 'Sora',sans-serif;color:var(--mu)}
.calmin .sc b{font-size:13px;font-weight:500;line-height:1.25}
.calmin .sc.fin{opacity:.14;filter:grayscale(1)}
.calmin .sc.fin:hover{opacity:.5}
.calmin .sc.bloq{pointer-events:none;cursor:default;opacity:.12}
.calmin .svivo{font-size:10px;font-weight:700;color:#fff;background:#e5484d;border-radius:999px;padding:1px 7px;align-self:flex-start;margin-top:3px;animation:vivop 1.6s ease-in-out infinite}
.calmin .vista{display:flex;justify-content:center;gap:6px;margin:0 0 14px}
.calmin .vista a{font-size:12px;font-weight:600;color:var(--mu);text-decoration:none;padding:5px 14px;border-radius:999px;border:1px solid var(--bd)}
.calmin .vista a.on{background:var(--tx);color:var(--bg);border-color:var(--tx)}
.calmin .tira{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:0 0 18px}
.calmin .tira a{display:flex;flex-direction:column;align-items:center;gap:1px;padding:9px 0 8px;border-radius:12px;border:1px solid var(--bd);background:var(--sf);color:var(--tx);text-decoration:none}
.calmin .tira a:hover{border-color:var(--ac)}
.calmin .tira a span{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--mu)}
.calmin .tira a b{font-size:18px;font-weight:600}
.calmin .tira a i{display:flex;gap:3px;height:5px;align-items:center}
.calmin .tira a i u{width:5px;height:5px;border-radius:50%;background:var(--mu);opacity:.6}
.calmin .tira a.hoy b{color:var(--ac)}
.calmin .tira a.sel{background:var(--tx);border-color:var(--tx);color:var(--bg)}
.calmin .tira a.sel span,.calmin .tira a.sel b{color:var(--bg)}
.calmin .tira a.sel i u{background:var(--bg);opacity:.8}
.calmin .dtit{font-size:13px;color:var(--mu);margin:0 0 10px}
.calmin .dlist{display:grid;grid-template-columns:52px minmax(0,1fr);gap:10px 8px;align-items:stretch}
.calmin .slh{font:600 13px 'Sora',sans-serif;color:var(--mu);padding-top:14px}
.calmin .slc{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--sf);border:1px solid var(--bd);border-left:3px solid var(--c,var(--ac));border-radius:12px;padding:12px 14px;cursor:pointer;min-width:0}
.calmin .slc:hover{border-color:var(--c,var(--ac))}
.calmin .slt{display:flex;flex-direction:column;gap:2px;min-width:0}
.calmin .slt b{font-size:15px;font-weight:600}
.calmin .slt small{font-size:12px;color:var(--mu)}
.calmin .slt small.vivo{color:#e5484d;font-weight:700}
.calmin .slc .btn{white-space:nowrap;flex:none}
.calmin .slc.fin{opacity:.45}
.calmin .slc.bloq{pointer-events:none;cursor:default}
.calmin .dvac{grid-column:1 / -1;text-align:center;padding:28px 0;color:var(--mu);font-size:14px}
@keyframes vivop{50%{opacity:.55}}
@media (max-width:760px){
  .calmin .sem{display:block}
  .calmin .sdia{display:grid;grid-template-columns:64px 1fr;column-gap:10px;align-items:start;border-right:0;border-bottom:1px solid var(--bd);padding:12px 4px;min-height:0}
  .calmin .sdh{grid-row:1 / span 20}
  .calmin .sdh b{font-size:22px}
}
`;
