import { fmt, fmtL, DIAS, dow, tono, addDays, enSem, feriado, cargaGrupo } from '../core/index.js';
import { pc, r1 } from './ui.jsx';

/** Barras de carga por día. data: [{d, v, v2?, hl?, nd?}]. Con v2 muestra "antes" (gris) vs "después" (color). */
export function Barras({ data, prm, h = 210 }) {
  const pair = data.some((x) => x.v2 != null), bw = pair ? 40 : 28, pl = 34, pb = 34, pt = 12;
  const W = Math.max(380, pl + 10 + data.length * (bw + 8)), ih = h - pb - pt;
  const y = (v) => pt + ih - (ih * Math.min(v, 100)) / 100;
  return (
    <div className="overflow-x-auto">
      <svg className="chart" viewBox={`0 0 ${W} ${h}`} width="100%" style={{ maxWidth: Math.max(W, 600) }}>
        <defs><pattern id="hat" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="#9AA5B4" /></pattern></defs>
        {[0, 50, 100].map((v) => <g key={v}><line className="ax" x1={pl} x2={W - 6} y1={y(v)} y2={y(v)} /><text x={pl - 4} y={y(v) + 3} textAnchor="end">{v}%</text></g>)}
        {[[prm.verde, '#E0A800'], [prm.rojo, '#C62828']].map(([v, c]) => (
          <g key={v}><line className="th" stroke={c} x1={pl} x2={W - 6} y1={y(v)} y2={y(v)} /><text x={W - 8} y={y(v) - 3} textAnchor="end" style={{ fill: c }}>{v}%</text></g>
        ))}
        {data.map((x, i) => {
          const x0 = pl + 8 + i * (bw + 8);
          let barra;
          if (x.nd) barra = <rect x={x0} y={pt} width={bw} height={ih} fill="url(#hat)" opacity=".5"><title>{`${fmt(x.d)}: ${x.nd}`}</title></rect>;
          else if (pair) {
            const t = tono(prm, x.v2);
            barra = <>
              <rect x={x0} y={y(x.v)} width={bw / 2 - 1} height={y(0) - y(x.v)} fill="#B0BAC9"><title>{`${fmt(x.d)} · antes: ${pc(x.v)}`}</title></rect>
              <rect x={x0 + bw / 2} y={y(x.v2)} width={bw / 2 - 1} height={y(0) - y(x.v2)} fill={t.col} stroke={x.hl ? '#1D2433' : 'none'} strokeWidth="2"><title>{`${fmt(x.d)} · después: ${pc(x.v2)} (${t.t})`}</title></rect>
              <text x={x0 + bw * 0.75} y={y(x.v2) - 3} textAnchor="middle">{Math.round(x.v2)}</text>
            </>;
          } else {
            const t = tono(prm, x.v);
            barra = <>
              <rect x={x0} y={y(x.v)} width={bw} height={Math.max(0, y(0) - y(x.v))} rx="2" fill={t.col}><title>{`${fmtL(x.d)}\nCarga: ${pc(x.v)} · ${t.t}`}</title></rect>
              {x.v > 0 && <text x={x0 + bw / 2} y={y(x.v) - 3} textAnchor="middle">{Math.round(x.v)}</text>}
            </>;
          }
          return <g key={x.d}>{barra}<text x={x0 + bw / 2} y={h - pb + 13} textAnchor="middle">{DIAS[dow(x.d)]}</text><text x={x0 + bw / 2} y={h - pb + 25} textAnchor="middle">{x.d.slice(8)}/{x.d.slice(5, 7)}</text></g>;
        })}
      </svg>
      {pair && <p className="text-xs text-slate-500">Gris = carga antes · color = carga después de agregar la actividad.</p>}
    </div>
  );
}

/** Grafo O → candidatos → F. k: null = resultado final, -1 = antes de ejecutar, i = estado tras el paso i de Dijkstra. */
export function GrafoSVG({ R, k, sel, onSel, prm }) {
  const dias = R.ventana, rowH = 58, H = Math.max(190, dias.length * rowH + 24), W = 700, xO = 46, xD = 350, xF = 650, yO = H / 2, yd = (i) => 14 + i * rowH + rowH / 2;
  const snap = k == null ? null : k < 0 ? { dist: Object.fromEntries(R.g.nodes.map((n) => [n, n === 'O' ? 0 : Infinity])), done: [], u: null } : R.dj.steps[k];
  const dist = snap ? snap.dist : R.dj.dist, done = new Set(snap ? snap.done : R.dj.steps.map((s) => s.u));
  const cam = new Set(done.has('F') ? R.path : []), cur = snap ? snap.u : null;
  const dl = (n) => (dist[n] === Infinity || dist[n] == null ? '∞' : r1(dist[n]));
  const nodo = (x, lab, id) => (
    <g key={id}>
      <circle cx={x} cy={yO} r="18" fill={id === cur ? '#FFF3C4' : done.has(id) ? '#1F3864' : '#fff'} stroke="#1F3864" strokeWidth="2" />
      <text x={x} y={yO + 4} textAnchor="middle" style={{ fontWeight: 800, fontSize: 13, fill: done.has(id) && id !== cur ? '#fff' : '#1F3864' }}>{lab}</text>
      <text x={x} y={yO + 34} textAnchor="middle" className="gd">d={dl(id)}</text>
    </g>
  );
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }}>
        {dias.map((d, i) => {
          const c = R.por[d], y = yd(i);
          if (!c) return (
            <g key={d} opacity=".6"><title>{`${fmtL(d)}: ${R.excl[d]}\nEl nodo no se crea.`}</title>
              <rect x={xD - 66} y={y - 20} width="132" height="40" rx="8" fill="#ECEFF1" stroke="#90A4AE" strokeDasharray="2 2" />
              <text x={xD} y={y - 3} textAnchor="middle" className="gt" textDecoration="line-through">{fmt(d)}</text>
              <text x={xD} y={y + 12} textAnchor="middle" className="gs">✕ no disponible</text></g>
          );
          const on = cam.has(d), col = on ? '#2E7D32' : '#9FB3CF', wd = on ? 3.5 : 1.5, lx = xO + (xD - 66 - xO) * 0.62, ly = yO + (y - yO) * 0.62;
          const t = tono(prm, c.despues), fill = d === cur ? '#FFF3C4' : done.has(d) ? '#EEF3FB' : '#fff', isSel = sel === d;
          return (
            <g key={d}>
              <line x1={xO + 18} y1={yO} x2={xD - 66} y2={y} stroke={col} strokeWidth={wd} />
              <rect x={lx - 20} y={ly - 9} width="40" height="16" rx="4" fill="#fff" stroke={col} />
              <text x={lx} y={ly + 3} textAnchor="middle" className="gs" style={{ fill: on ? '#1B5E20' : '#334', fontWeight: 700 }}>{r1(c.costo)}</text>
              <line x1={xD + 66} y1={y} x2={xF - 18} y2={yO} stroke={col} strokeWidth={wd} />
              <g onClick={() => onSel && onSel(d)} style={{ cursor: onSel ? 'pointer' : 'default' }}>
                <title>{`${fmtL(d)}\nCosto ${r1(c.costo)} · carga ${pc(c.antes)} → ${pc(c.despues)}\nSobrecargados: ${c.nsob}`}</title>
                <rect x={xD - 66} y={y - 20} width="132" height="40" rx="8" fill={fill} stroke={on ? '#2E7D32' : isSel ? '#2E6FD8' : c.tentativa ? '#1D2433' : '#6C86AD'} strokeWidth={on || isSel ? 3 : 1.5} strokeDasharray={c.tentativa ? '5 3' : undefined} />
                <text x={xD} y={y - 4} textAnchor="middle" className="gt">{fmt(d)}{c.tentativa ? ' (tent.)' : ''}</text>
                <text x={xD} y={y + 12} textAnchor="middle" className="gs">{pc(c.antes)} → <tspan style={{ fill: t.col, fontWeight: 700 }}>{pc(c.despues)}</tspan></text>
                <text x={xD + 72} y={y - 12} className="gd">d={dl(d)}</text>
              </g>
            </g>
          );
        })}
        {R.cand.length > 0 && <text x={(xD + 66 + xF) / 2} y={yO - 8} textAnchor="middle" className="gs">costo 0</text>}
        {nodo(xO, 'O', 'O')}{nodo(xF, 'F', 'F')}
      </svg>
      <p className="text-xs text-slate-500">Verde = camino elegido · amarillo = nodo extraído en este paso · azul oscuro = nodo cerrado · borde punteado = fecha tentativa · gris tachado = día no disponible (su nodo no se crea) · d = distancia acumulada.</p>
    </div>
  );
}

/** Mapa de calor días × semanas con G(d). */
export function MapaCalor({ db, S, m, prm }) {
  const nW = Math.ceil((((new Date(db.sem.fin) - new Date(db.sem.inicio)) / 864e5) + 1) / 7), dl = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
  const celdas = [];
  dl.forEach((n, j) => {
    celdas.push(<div key={'h' + j} className="text-xs font-semibold text-slate-500 flex items-center">{n}</div>);
    for (let w = 0; w < nW; w++) {
      const d = addDays(db.sem.inicio, w * 7 + j), f = feriado(db, d);
      if (!enSem(db, d)) { celdas.push(<div key={d} />); continue; }
      if (f) { celdas.push(<div key={d} title={`${fmt(d)}: ${f.nombre}`} className="text-center text-xs rounded" style={{ background: 'repeating-linear-gradient(45deg,#E3E7ED,#E3E7ED 4px,#CFD6DF 4px,#CFD6DF 8px)' }}>—</div>); continue; }
      const v = cargaGrupo(m, S, d, prm.K), t = tono(prm, v), a = v === 0 ? 0 : 0.25 + 0.75 * Math.min(v, 100) / 100;
      celdas.push(<div key={d} title={`${fmtL(d)} · semana ${w + 1}\nCarga: ${pc(v)} · ${t.t}`} className="text-center text-xs rounded py-1.5"
        style={{ background: v === 0 ? '#F4F6F9' : t.col + Math.round(a * 255).toString(16).padStart(2, '0'), color: v >= prm.rojo ? '#fff' : undefined, fontWeight: v >= prm.rojo ? 700 : 400 }}>{v ? Math.round(v) : ''}</div>);
    }
  });
  return (
    <div className="overflow-x-auto">
      <div className="grid gap-1" style={{ gridTemplateColumns: `44px repeat(${nW}, minmax(34px, 1fr))`, minWidth: 44 + nW * 36 }}>
        <div />{Array.from({ length: nW }, (_, i) => <div key={i} className="text-xs font-semibold text-slate-500 text-center">S{i + 1}</div>)}
        {celdas}
      </div>
    </div>
  );
}
