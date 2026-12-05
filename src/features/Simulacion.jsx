import { useReducer, useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { reducer } from '../state/reducer.js';
import { misCursos, cursoDe } from '../state/selectors.js';
import {
  recomendar, validarTentativa, matriculados, mapaPuntos, puntos, cargaInd, cargaGrupo, estadoEnc, statsEnc, validarLimite, mensajeLimite,
  addDays, diff, fmt, fmtL, tono, TIPOS, PESOS, feriado,
} from '../core/index.js';
import { Titulo, Card, Btn, Msg, Chips, Field, Tabla, Badge, Semaforo, inputCls, pc, r2 } from '../components/ui.jsx';
import Calendario, { IconoFeriado } from '../components/Calendario.jsx';
import { Resultados, BadgeEnc } from './Encuestas.jsx';

const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
const PASOS = ['Publicar', 'Pasan los días', 'Votación', 'Decisión', 'Horarios'];
const TIPOS_SIM = ['practica', 'trabajo', 'proyecto', 'examen'];

/** Primera fecha hábil, válida y no feriada, a ~2 semanas de hoy: deja tiempo para que la encuesta se abra. */
function fechaInicial(db, hoy, user) {
  for (let i = 14; i < 70; i++) { const d = addDays(hoy, i), v = validarTentativa(db, d, user, hoy); if (v.ok && !v.feriado) return d; }
  return addDays(hoy, 14);
}

function Pasos({ paso, max, onGo }) {
  return (
    <ol className="flex flex-wrap gap-2 mb-4">
      {PASOS.map((t, i) => {
        const n = i + 1, hecho = n < paso, act = n === paso, ok = n <= max;
        return (
          <li key={t}>
            <button type="button" disabled={!ok} onClick={() => onGo(n)}
              className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full text-sm transition-colors disabled:cursor-not-allowed ${act ? 'bg-unsa-guinda text-white font-medium' : ok ? 'bg-white text-stone-700 hover:bg-stone-50' : 'bg-white/60 text-stone-400'}`}>
              <span className={`w-6 h-6 rounded-full grid place-items-center text-xs font-semibold ${act ? 'bg-white/20' : hecho ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100'}`}>{hecho ? '✓' : n}</span>{t}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function SimInner({ onReset }) {
  const { state, user, toast } = useApp();
  const [sim, dsp] = useReducer(reducer, null, () => clone(state));
  const db = sim.dbs[sim.activo], prm = sim.prm, hoy = sim.hoy;
  const mc = misCursos(sim);
  const [paso, setPaso] = useState(1), [max, setMax] = useState(1);
  const [f, setF] = useState(() => ({ curso: mc[0], tipo: 'practica', nombre: 'Práctica calificada (simulación)', peso: 4, d0: fechaInicial(db, hoy, user) }));
  const [R, setR] = useState(null), [sel, setSel] = useState(null);
  const [ctx, setCtx] = useState(null); // { actId, fechaOrig, decision, fechaNueva }
  const [modo, setModo] = useState('real');
  const [R2, setR2] = useState(null), [sel2, setSel2] = useState(null), [cambiando, setCambiando] = useState(false);
  const [vista, setVista] = useState('GRUPO');

  const ir = (n) => { setPaso(n); setMax((m) => Math.max(m, n)); };
  const reiniciar = onReset;

  if (!mc.length) return <><Titulo>Simulación del flujo</Titulo><Msg nivel="w">No tiene cursos asignados en este semestre.</Msg></>;

  const act = ctx && db.acts.find((a) => a.id === ctx.actId);
  const enc = act && db.encuestas.find((e) => e.actId === act.id);
  const cursoC = cursoDe(db, f.curso);

  /* ---- Paso 1 ---- */
  const calcular = () => {
    const v = validarTentativa(db, f.d0, user, hoy);
    if (!v.ok) return toast(v.txt, 'e', 'Fecha no válida');
    if (!f.nombre.trim()) return toast('Escriba un nombre para la actividad.', 'e', 'Falta el nombre');
    const L = validarLimite(db, { curso: f.curso, tipo: f.tipo, nombre: f.nombre });
    if (!L.ok) return toast(mensajeLimite(L, cursoC.corto).txt + ' Elija otro tipo de actividad para la simulación.', 'w', 'Límite de exámenes');
    const r = recomendar(db, { ...f, peso: +f.peso, docente: user, excluir: null }, prm, hoy);
    setR(r); setSel(r.mejor || null);
  };
  const publicar = () => {
    if (!sel) return;
    const id = 'A' + (db.seq + 1);
    dsp({ type: 'ACT_CONFIRM', form: { curso: f.curso, tipo: f.tipo, nombre: f.nombre.trim(), peso: +f.peso, fecha: sel, crearEnc: true }, etiqueta: '(simulación)' });
    setCtx({ actId: id, fechaOrig: sel, inicio: hoy, decision: null, fechaNueva: null }); ir(2);
  };

  /* ---- Paso 2 ---- */
  const irA = (iso) => { if (act && iso < act.fecha && iso >= hoy) dsp({ type: 'SET_HOY', fecha: iso }); };
  const est = enc ? estadoEnc(enc, hoy) : null;

  /* ---- Paso 3 ---- */
  const votar = () => {
    if (est !== 'abierta') return toast('La encuesta todavía no está abierta: avance los días en el paso 2.', 'w', 'Encuesta cerrada');
    const m = mapaPuntos(db), S = matriculados(db, enc.curso).filter((sid) => !enc.participantes.some((p) => p.sid === sid));
    const votos = S.map((sid, i) => {
      const pct = cargaInd(puntos(m, sid, act.fecha), prm.K);
      const v = modo === 'real' ? Math.max(1, Math.min(5, Math.round(1 + pct / 25))) : modo === 'alta' ? (i % 5 === 4 ? 3 : i % 2 ? 5 : 4) : (i % 4 === 3 ? 3 : i % 2 ? 1 : 2);
      return { sid, resp: { q1: v } };
    });
    if (!votos.length) return toast('Todos los estudiantes ya votaron.', 'i', 'Sin pendientes');
    dsp({ type: 'ENC_SIMULAR', id: enc.id, votos });
    toast(`${votos.length} estudiantes respondieron de forma anónima.`, 'o', 'Votos simulados');
  };

  /* ---- Paso 4 ---- */
  const mantener = () => { setCtx({ ...ctx, decision: 'mantener', fechaNueva: act.fecha }); setCambiando(false); ir(5); };
  const buscar = () => {
    const r = recomendar(db, { curso: act.curso, tipo: act.tipo, peso: act.peso, d0: act.fecha, nombre: act.nombre, docente: user, excluir: act.id }, prm, hoy);
    setR2(r); setSel2(r.cand.find((c) => c.d !== act.fecha && c.d === r.mejor)?.d || r.cand.find((c) => c.d !== act.fecha)?.d || null); setCambiando(true);
  };
  const aceptar = () => {
    dsp({ type: 'ACT_CONFIRM', form: { excluir: act.id, fecha: sel2 } });
    setCtx({ ...ctx, decision: 'cambiar', fechaNueva: sel2 }); setCambiando(false); ir(5);
  };

  /* ---- Tablas de candidatos ---- */
  const TablaCand = ({ r, valor, onSel, actual }) => (
    <>
      <Tabla><thead><tr><th></th><th>Fecha</th><th>Carga del grupo con la actividad</th><th>Sobrecargados</th><th>Costo</th></tr></thead>
        <tbody>{r.cand.map((c) => {
          const t = tono(prm, c.despues), esAct = c.d === actual;
          return (
            <tr key={c.d} onClick={() => !esAct && onSel(c.d)} className={`${esAct ? 'opacity-60' : 'cursor-pointer hover:bg-stone-50'} ${valor === c.d ? 'bg-unsa-guinda/5' : ''}`}>
              <td><input type="radio" readOnly disabled={esAct} checked={valor === c.d} /></td>
              <td className="whitespace-nowrap">{fmtL(c.d)} {c.d === r.mejor && <Badge kind="star">★ recomendada</Badge>} {esAct && <Badge kind="reem">fecha actual</Badge>}{!actual && c.tentativa && <Badge kind="tent">tentativa</Badge>}</td>
              <td>{pc(c.despues)} <Semaforo t={t} /></td><td>{c.nsob}</td><td><b>{r2(+c.costo.toFixed(1))}</b></td>
            </tr>
          );
        })}</tbody></Tabla>
      {Object.keys(r.excl).length > 0 && (
        <div className="mt-2 text-xs text-stone-500 space-y-0.5">
          <div className="font-medium">Días descartados (el nodo no se crea):</div>
          {Object.entries(r.excl).map(([d, m]) => <div key={d} className={feriado(db, d) ? 'flex items-center gap-1 text-red-700' : ''}>{feriado(db, d) && <IconoFeriado className="w-3.5 h-3.5" />}{fmtL(d)} · {m}</div>)}
        </div>
      )}
    </>
  );

  /* ---- Paso 5 ---- */
  const S5 = act ? matriculados(db, act.curso) : [];
  const m5 = mapaPuntos(db);
  const fechaFin = act ? act.fecha : null;
  const estSel = vista !== 'GRUPO' && db.estudiantes.find((x) => x.id === vista);
  const medida = (d) => (estSel ? cargaInd(puntos(m5, estSel.id, d), prm.K) : cargaGrupo(m5, S5, d, prm.K));

  return (
    <>
      <Titulo sub="Recorrido completo y de ensayo: publica una actividad, adelanta los días, mira los votos, acepta o rechaza el cambio de fecha y comprueba cómo queda en los horarios.">Simulación del flujo</Titulo>
      <Msg nivel="i"><b>Es un ensayo aislado.</b> Trabaja sobre una copia de los datos: nada de lo que hagas aquí cambia el cronograma real, la fecha de «hoy» ni las encuestas reales. Fecha simulada: <b>{fmtL(hoy)}</b>.
        <Btn sm className="ml-3" onClick={reiniciar}>Reiniciar simulación</Btn></Msg>
      <Pasos paso={paso} max={max} onGo={setPaso} />

      {paso === 1 && (
        <Card title="1 · El docente publica una actividad" right={<Badge kind="dj">Mecanismo 1 · Dijkstra</Badge>}>
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="Curso" className="md:col-span-2"><Chips valor={f.curso} onChange={(c) => { setF({ ...f, curso: c }); setR(null); }} opciones={mc.map((c) => ({ v: c, label: cursoDe(db, c).corto }))} /></Field>
            <Field label="Tipo" className="md:col-span-2"><Chips valor={f.tipo} onChange={(t) => { setF({ ...f, tipo: t }); setR(null); }} opciones={TIPOS_SIM.map((t) => ({ v: t, label: TIPOS[t] }))} /></Field>
            <Field label="Nombre"><input className={inputCls} value={f.nombre} onChange={(e) => { setF({ ...f, nombre: e.target.value }); setR(null); }} /></Field>
            <Field label="Fecha tentativa"><input type="date" className={inputCls} value={f.d0} min={hoy} max={db.sem.fin} onChange={(e) => { setF({ ...f, d0: e.target.value }); setR(null); }} /></Field>
            <Field label="Peso (1 a 5)" className="md:col-span-2"><Chips valor={+f.peso} onChange={(p) => { setF({ ...f, peso: p }); setR(null); }} opciones={PESOS.map((p) => ({ v: p.p, label: p.p, sub: p.n }))} /></Field>
          </div>
          <div className="mt-3"><Btn variant="pri" onClick={calcular}>Calcular recomendación</Btn></div>
          {R && (R.sinFechaValida ? <Msg nivel="w">No hay ninguna fecha válida en la ventana: se conservaría la fecha tentativa.</Msg> : <>
            <Msg nivel="o">Dijkstra recomienda <b>{fmtL(R.mejor)}</b>. Puede elegir otra alternativa o mantener su fecha tentativa.</Msg>
            <TablaCand r={R} valor={sel} onSel={setSel} />
            <div className="mt-3"><Btn variant="pri" disabled={!sel} onClick={publicar}>Confirmar {sel ? fmt(sel) : ''} y publicar con encuesta</Btn></div>
          </>)}
        </Card>
      )}

      {paso === 2 && act && enc && (
        <Card title="2 · Pasan los días" right={<BadgeEnc e={enc} hoy={hoy} />}>
          <p className="text-sm text-stone-600 mb-3">«{act.nombre}» ({cursoDe(db, act.curso).corto}, peso {act.peso}) quedó para el <b>{fmtL(act.fecha)}</b>. La encuesta se programó sola: <b>abre el {fmtL(enc.apertura)}</b> y cierra el día de la actividad.</p>
          <div className="relative h-2 bg-stone-200 rounded-full my-8 mx-2">
            {[['Hoy', hoy, 'bg-unsa-guinda'], ['Abre', enc.apertura, 'bg-amber-500'], ['Actividad', act.fecha, 'bg-stone-800']].map(([t, d, c]) => {
              const a0 = ctx.inicio, pcnt = Math.max(0, Math.min(100, (100 * diff(a0, d)) / Math.max(1, diff(a0, act.fecha))));
              return <div key={t} className="absolute -top-1.5" style={{ left: `${pcnt}%` }}><div className={`w-4 h-4 rounded-full ring-2 ring-white ${c}`} /><div className="absolute top-5 -translate-x-1/2 left-2 text-[11px] text-stone-600 whitespace-nowrap">{t}<br />{fmt(d)}</div></div>;
            })}
          </div>
          <div className="flex flex-wrap gap-2 mt-10">
            <Btn onClick={() => irA(addDays(hoy, 1))}>+1 día</Btn>
            <Btn onClick={() => irA(addDays(hoy, 3))}>+3 días</Btn>
            <Btn onClick={() => irA(addDays(hoy, 7))}>+1 semana</Btn>
            <Btn variant="pri" onClick={() => irA(enc.apertura > hoy ? enc.apertura : hoy)}>Ir al día en que abre la encuesta</Btn>
            <Btn onClick={() => irA(addDays(act.fecha, -1))}>Un día antes de la actividad</Btn>
          </div>
          {est === 'abierta' ? <Msg nivel="o">La encuesta está <b>abierta</b>: los estudiantes del curso ya pueden votar.</Msg> : <Msg nivel="w">La encuesta todavía no abre (faltan {Math.max(0, diff(hoy, enc.apertura))} día(s)). Adelante la fecha para continuar.</Msg>}
          <div className="mt-2"><Btn variant="pri" disabled={est !== 'abierta'} onClick={() => ir(3)}>Continuar a la votación</Btn></div>
        </Card>
      )}

      {paso === 3 && act && enc && (() => {
        const s = statsEnc(db, enc);
        return (
          <Card title="3 · Los estudiantes votan" right={<Badge kind="vt">Mecanismo 2 · Votaciones</Badge>}>
            <p className="text-sm text-stone-600 mb-2">Cada estudiante de {cursoDe(db, act.curso).corto} valora su carga de 1 a 5. Las respuestas son anónimas. Elija cómo se comportará el grupo:</p>
            <Chips valor={modo} onChange={setModo} opciones={[{ v: 'real', label: 'Según su carga real del día', sub: 'usa los pesos del cronograma' }, { v: 'alta', label: 'Mayoría con carga alta' }, { v: 'baja', label: 'Mayoría con carga baja' }]} />
            <div className="mt-3 flex gap-2 items-center"><Btn variant="pri" disabled={est !== 'abierta'} onClick={votar}>Simular votos del curso</Btn><span className="text-xs text-stone-500">Participaron {s.n} de {s.N}</span></div>
            {est !== 'abierta' && <Msg nivel="w">La encuesta no está abierta en la fecha simulada.</Msg>}
            {s.n > 0 && <div className="mt-4"><Resultados e={enc} contraste={false} /></div>}
            <div className="mt-3"><Btn variant="pri" disabled={!s.n} onClick={() => ir(4)}>Continuar: el docente decide</Btn></div>
          </Card>
        );
      })()}

      {paso === 4 && act && enc && (() => {
        const S = matriculados(db, act.curso), G = cargaGrupo(mapaPuntos(db), S, act.fecha, prm.K), s = statsEnc(db, enc);
        return (
          <Card title="4 · El docente analiza los votos y decide" right={<Badge kind="dj">Decisión final: docente</Badge>}>
            <Resultados e={enc} contraste={false} />
            <Msg nivel="i">Contraste con el cronograma · {fmtL(act.fecha)}: carga del grupo <b>{pc(G)}</b> <Semaforo t={tono(prm, G)} />. {s.n && s.alt / s.n >= 0.5 ? 'La mayoría percibe carga elevada.' : 'La mayoría no percibe carga elevada.'} La encuesta no cambia fechas por sí sola.</Msg>
            {!cambiando ? (
              <div className="flex flex-wrap gap-2 mt-2">
                <Btn onClick={mantener}>Rechazar el cambio · mantener {fmt(act.fecha)}</Btn>
                <Btn variant="pri" onClick={buscar}>Aceptar · buscar nueva fecha con Dijkstra</Btn>
              </div>
            ) : R2 && (
              <div className="mt-2">
                {R2.sinFechaValida ? <Msg nivel="w">No hay fechas válidas en la ventana: se conserva la fecha actual.</Msg> : <>
                  <p className="text-sm text-stone-600 mb-2">Nueva recomendación, a pedido del docente (no es automática). Elija la fecha a la que se movería:</p>
                  <TablaCand r={R2} valor={sel2} onSel={setSel2} actual={act.fecha} />
                </>}
                <div className="flex gap-2 mt-3"><Btn variant="pri" disabled={!sel2} onClick={aceptar}>Confirmar cambio a {sel2 ? fmt(sel2) : '…'}</Btn><Btn onClick={() => setCambiando(false)}>Volver</Btn></div>
              </div>
            )}
          </Card>
        );
      })()}

      {paso === 5 && act && ctx.decision && (
        <Card title="5 · Cómo queda en los horarios">
          {ctx.decision === 'cambiar'
            ? <Msg nivel="o">Se <b>aceptó</b> el cambio: «{act.nombre}» pasó del <b>{fmtL(ctx.fechaOrig)}</b> al <b>{fmtL(ctx.fechaNueva)}</b>. El peso {act.peso} se conserva y los cronogramas individuales se actualizaron. El delegado/a verá el aviso en «Seguimiento» para informar a sus compañeros.</Msg>
            : <Msg nivel="i">Se <b>rechazó</b> el cambio: «{act.nombre}» se mantiene el <b>{fmtL(act.fecha)}</b>.</Msg>}
          <Field label="Ver el horario de"><Chips valor={vista} onChange={setVista} opciones={[{ v: 'GRUPO', label: 'Todo el grupo' }, ...S5.map((id) => ({ v: id, label: id, sub: (db.estudiantes.find((x) => x.id === id) || {}).nombre?.split(' ')[0] }))]} /></Field>
          <Tabla><thead><tr><th>Fecha</th><th>{estSel ? `Carga de ${estSel.nombre}` : 'Carga del grupo'}</th><th></th></tr></thead>
            <tbody>
              {ctx.decision === 'cambiar' && <tr><td>{fmtL(ctx.fechaOrig)} <span className="text-xs text-stone-400">(fecha original, ya sin la actividad)</span></td><td>{pc(medida(ctx.fechaOrig))}</td><td><Semaforo t={tono(prm, medida(ctx.fechaOrig))} /></td></tr>}
              <tr><td><b>{fmtL(fechaFin)}</b> <span className="text-xs text-stone-400">(fecha final)</span></td><td>{pc(medida(fechaFin))}</td><td><Semaforo t={tono(prm, medida(fechaFin))} /></td></tr>
            </tbody></Tabla>
          <div className="mt-3">
            <Calendario key={vista + fechaFin} db={db} cursos={estSel ? estSel.cursos : [act.curso]} est={estSel ? estSel.id : undefined} prm={prm} hoy={hoy} mesInicial={fechaFin.slice(0, 7)} />
          </div>
          <div className="mt-3"><Btn onClick={reiniciar}>Reiniciar y probar otro caso</Btn></div>
        </Card>
      )}
    </>
  );
}

/** Al reiniciar se vuelve a montar el ensayo con una copia nueva de los datos reales. */
export default function Simulacion() {
  const [k, setK] = useState(0);
  return <SimInner key={k} onReset={() => setK(k + 1)} />;
}
