import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { yo } from '../state/selectors.js';
import { ciclosActivos, cicloEstudiante, semanasSem, estadoSemanal, statsSemanal, regSemanal, proximaSemanal, lecturaSemanal, etiquetaCiclo, fmt, fmtL, fmtF } from '../core/index.js';
import { Titulo, Card, Btn, Chips, Tabla, Msg, Kpi, Kpis, pc, r2 } from '../components/ui.jsx';

/** Estudiante / delegado: «¿Qué tal fue tu semana?» (1–5) de su semestre. */
export function CardSemanalEstudiante() {
  const { state, db, dispatch, toast } = useApp();
  const [v, setV] = useState(null), hoy = state.hoy, yoE = yo(state);
  const ciclo = yoE && cicloEstudiante(state.plan, db, yoE);
  if (!ciclo) return null;
  const ws = semanasSem(db), abierta = ws.find((w) => estadoSemanal(w, hoy) === 'abierta'), prox = proximaSemanal(db, hoy);
  const ya = abierta && regSemanal(db, abierta.ini, ciclo).part.includes(yoE.id);
  const enviar = () => {
    if (!v) return toast('Elige un valor de 1 a 5 para tu semana.', 'e', 'Falta tu respuesta');
    if (dispatch({ type: 'SEMANAL_RESPOND', ini: abierta.ini, v })) { setV(null); toast('Tu respuesta es anónima: solo se registra que participaste. ¡Gracias!', 'o', 'Respuesta enviada'); }
  };
  const mias = ws.filter((w) => regSemanal(db, w.ini, ciclo).part.includes(yoE.id)).length;
  return (
    <Card kind="vt" title={`Encuesta semanal · ${etiquetaCiclo(ciclo)}`} right={<span className="text-xs text-stone-500">Has respondido {mias} semana(s)</span>}>
      {!abierta ? <p className="text-sm text-stone-500">{prox ? `La próxima encuesta (semana ${prox.n}) se abre el ${fmtL(prox.abre)}.` : 'No quedan encuestas semanales en este periodo.'}</p>
        : ya ? <Msg nivel="o">✔ Ya respondiste la semana {abierta.n}. Gracias: tu respuesta es anónima.</Msg>
        : <>
          <p className="text-sm font-medium">¿Qué tal fue tu semana? <span className="text-xs font-normal text-stone-500">Semana {abierta.n} ({fmtF(abierta.ini)} – {fmtF(abierta.fin)}) · abierta hasta el {fmt(abierta.cierra)}</span></p>
          <p className="text-xs text-stone-500 mb-2">Considera todos tus cursos. 1 = semana muy liviana · 5 = semana muy cargada.</p>
          <div className="flex flex-wrap items-center gap-2">
            {[1, 2, 3, 4, 5].map((k) => <button key={k} type="button" onClick={() => setV(k)} className={`w-10 h-10 rounded-xl font-bold ${v === k ? 'bg-unsa-guinda text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}>{k}</button>)}
            <Btn variant="vt" onClick={enviar}>Enviar respuesta</Btn>
          </div>
        </>}
    </Card>
  );
}

const TXT = { baja: 'text-emerald-700', moderada: 'text-amber-700', alta: 'text-red-700', nd: 'text-stone-400' };

/** Coordinación (solo lectura): resultados de la encuesta semanal por semestre. */
export function EncCoordSemanal() {
  const { state, db } = useApp();
  const ciclos = ciclosActivos(state.plan, db), hoy = state.hoy, [sel, setSel] = useState(null), [wSel, setW] = useState(null);
  const n = ciclos.includes(sel) ? sel : ciclos[0];
  if (!ciclos.length) return <><Titulo sub="Encuesta semanal por semestre.">Encuestas semanales</Titulo><Msg nivel="w">El periodo aún no tiene estudiantes matriculados en cursos con ciclo definido.</Msg></>;
  const ws = semanasSem(db).filter((w) => estadoSemanal(w, hoy) !== 'programada');
  const w = ws.find((x) => x.n === wSel) || ws[ws.length - 1];
  const st = w && statsSemanal(state.plan, db, w.ini, n), l = st && lecturaSemanal(st.prom), mx = st ? Math.max(1, ...st.dist) : 1;
  return (
    <>
      <Titulo sub="Una encuesta por semana y por semestre: «¿Qué tal fue tu semana?» de 1 a 5. Vista de supervisión; respuestas anónimas.">Encuestas semanales</Titulo>
      <div className="mb-3"><Chips valor={n} onChange={(c) => { setSel(c); }} opciones={ciclos.map((c) => ({ v: c, label: `${etiquetaCiclo(c).split(' · ')[1]} semestre` }))} /></div>
      <Card title={`Semanas · ${etiquetaCiclo(n)}`}>
        {ws.length ? <div className="flex flex-wrap gap-1.5 mb-3">{ws.map((x) => <Btn key={x.n} sm variant={w && x.n === w.n ? 'vt' : 'def'} onClick={() => setW(x.n)}>S{x.n}</Btn>)}</div> : <p className="text-sm text-stone-500">Todavía no se abre ninguna semana.</p>}
        {st && <>
          <p className="text-sm mb-2">Semana {w.n} · {fmtF(w.ini)} – {fmtF(w.fin)} · {estadoSemanal(w, hoy) === 'abierta' ? `abierta hasta el ${fmt(w.cierra)}` : 'cerrada'}</p>
          <Kpis><Kpi valor={st.prom != null ? r2(st.prom) : '—'} label="Promedio del semestre" /><Kpi valor={`${st.n}/${st.N}`} label="Respuestas / estudiantes" /><Kpi valor={pc(100 * st.part)} label="Participación" /><Kpi valor={l.t} label="Lectura de referencia" /></Kpis>
          <svg className="chart" viewBox="0 0 260 120" width="260">{st.dist.map((c, i) => { const hh = (80 * c) / mx, x = 20 + i * 46; return <g key={i}><rect x={x} y={95 - hh} width="32" height={hh} fill={i >= 3 ? '#781D32' : '#D6B4BD'} rx="2"><title>{`Valor ${i + 1}: ${c}`}</title></rect><text x={x + 16} y="112" textAnchor="middle">{i + 1}</text></g>; })}</svg>
          <p className={`text-xs font-semibold ${TXT[l.nivel]}`}>{l.t} · 1,0–2,4 baja · 2,5–3,4 moderada · 3,5–5,0 alta</p>
        </>}
      </Card>
      <p className="text-xs text-stone-500">Los resultados por curso o por actividad son responsabilidad de cada docente, en su sección «Encuestas». Aquí solo se ve el semestre completo.</p>
    </>
  );
}
