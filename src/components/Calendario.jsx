import { useState } from 'react';
import { feriado, enSem, isWeekend, dow, afecta, mapaPuntos, puntos, cargaInd, tono, TIPOS, MESES_ES } from '../core/index.js';
import { Btn, Dot } from './ui.jsx';
import { cursoDe } from '../state/selectors.js';

/** Calendario mensual. `est` (id de estudiante) muestra solo sus actividades y su carga del día. */
export const IconoFeriado = ({ className = 'w-3 h-3' }) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Feriado">
    <path d="M4 14V2.5" /><path d="M4 3h8l-1.8 2.6L12 8.2H4" fill="currentColor" fillOpacity=".25" />
  </svg>
);

export default function Calendario({ db, cursos, est, prm, hoy, mesInicial }) {
  const ini = db.sem.inicio.slice(0, 7), fin = db.sem.fin.slice(0, 7);
  const [mes, setMes] = useState((mesInicial || (hoy >= db.sem.inicio && hoy <= db.sem.fin ? hoy : db.sem.inicio)).slice(0, 7));
  const [dia, setDia] = useState(null);
  const [y, m] = mes.split('-').map(Number), first = mes + '-01', off = (dow(first) + 6) % 7, dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mp = est ? mapaPuntos(db) : null;
  const nav = (n) => { let mm = m + n, yy = y; if (mm < 1) { mm = 12; yy--; } if (mm > 12) { mm = 1; yy++; } const k = `${yy}-${String(mm).padStart(2, '0')}`; if (k >= ini && k <= fin) setMes(k); };
  const actsDe = (iso) => db.acts.filter((a) => a.fecha === iso && cursos.includes(a.curso) && (!est || afecta(a, est, db)));
  const celdas = [];
  for (let i = 0; i < off; i++) celdas.push(<div key={'v' + i} />);
  for (let d = 1; d <= dim; d++) {
    const iso = `${mes}-${String(d).padStart(2, '0')}`, f = feriado(db, iso), as = actsDe(iso);
    const v = est && as.length ? cargaInd(puntos(mp, est, iso), prm.K) : null;
    celdas.push(
      <div key={iso} onClick={() => setDia(iso)} title={f ? `Feriado: ${f.nombre}` : undefined}
        className={`min-h-[70px] rounded-lg p-1 cursor-pointer text-xs ${f ? 'bg-red-50 ring-1 ring-red-300' : isWeekend(iso) ? 'bg-stone-50' : 'bg-stone-100/60'} ${iso === hoy ? 'ring-2 ring-unsa-guinda' : ''} ${enSem(db, iso) ? '' : 'opacity-40'}`}>
        <div className="flex justify-between font-semibold"><span>{d}</span>{v != null && <span className="px-1 rounded text-white" style={{ background: tono(prm, v).col }}>{Math.round(v)}%</span>}</div>
        {f && <div className="flex items-center gap-0.5 text-[10px] font-medium text-red-700 leading-tight"><IconoFeriado className="w-3 h-3 shrink-0" /><span className="truncate">{f.nombre.split(' (')[0]}</span></div>}
        {as.map((a) => <div key={a.id} className="text-white rounded px-1 mt-0.5 truncate text-[10px]" style={{ background: cursoDe(db, a.curso).color }} title={`${cursoDe(db, a.curso).corto} · ${a.nombre}\n${TIPOS[a.tipo]} · peso ${a.peso}`}><b>{a.peso}</b> {cursoDe(db, a.curso).corto}</div>)}
      </div>
    );
  }
  const detalle = dia && actsDe(dia);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2"><Btn sm onClick={() => nav(-1)}>◀</Btn><b className="capitalize">{MESES_ES[m - 1]} {y}</b><Btn sm onClick={() => nav(1)}>▶</Btn></div>
        <div className="flex flex-wrap gap-2 text-xs">{cursos.map((id) => <span key={id}><Dot color={cursoDe(db, id).color} />{cursoDe(db, id).corto}</span>)}<span className="inline-flex items-center gap-1 px-1.5 rounded bg-red-50 text-red-700 ring-1 ring-red-300"><IconoFeriado />Feriado</span></div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-stone-500 mb-1">{['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((x) => <div key={x}>{x}</div>)}</div>
      <div className="grid grid-cols-7 gap-1">{celdas}</div>
      <p className="text-xs text-stone-500 mt-1">El número en cada etiqueta es el peso (1–5). Clic en un día para ver el detalle.{est ? ' La etiqueta de color es tu carga del día (% de K).' : ''}</p>
      {dia && (
        <div className="mt-3 rounded-xl p-3 bg-stone-50 text-sm">
          <div className="flex justify-between"><b>{dia}</b><Btn sm onClick={() => setDia(null)}>✕</Btn></div>
          {feriado(db, dia) && <p className="flex items-center gap-1.5 text-red-700 font-medium"><IconoFeriado className="w-4 h-4" />Feriado: {feriado(db, dia).nombre} (día no disponible)</p>}
          {detalle.length ? <ul className="list-disc pl-5">{detalle.map((a) => <li key={a.id}>{cursoDe(db, a.curso).corto} · {a.nombre} <span className="text-stone-500">({TIPOS[a.tipo]}, peso {a.peso})</span></li>)}</ul> : <p className="text-stone-500">Sin actividades.</p>}
        </div>
      )}
    </div>
  );
}
