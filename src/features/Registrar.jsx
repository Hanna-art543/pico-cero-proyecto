import { useState, useEffect, Fragment } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { misCursos, cursoDe } from '../state/selectors.js';
import {
  recomendar, validarTentativa, matriculados, mapaPuntos, cargaGrupo, diasHabiles, addDays, wdIndex, docDisp, DIAS, fmt, fmtL, TIPOS, PESOS, ENCUESTA_TIPO,
  construirCaso, coincideCaso, autotest, tono,
} from '../core/index.js';
import casoTxt from '../data/demo_caso_documento.txt?raw';
import { Titulo, Card, Btn, Msg, Field, inputCls, Badge, Tabla, Formula, Semaforo, pc, r1, r2 } from '../components/ui.jsx';
import { Barras, GrafoSVG } from '../components/charts.jsx';

const TIPOS_REG = ['examen', 'trabajo', 'tarea', 'practica', 'proyecto', 'otra'];
const vacio = (curso) => ({ curso, tipo: 'practica', nombre: '', peso: 0, d0: '', excluir: null, crearEnc: true });

export default function Registrar() {
  const { state, dispatch, db: dbReal, user, toast } = useApp();
  const [caso, setCaso] = useState(null);
  const db = caso || dbReal, doc = caso ? 'DC' : user, hoyEf = caso ? null : state.hoy, prm = state.prm;
  const cursosDoc = caso ? ['IHC'] : misCursos(state);
  const [f, setF] = useState(() => vacio(cursosDoc[0]));
  const [R, setR] = useState(null), [sel, setSel] = useState(null), [paso, setPaso] = useState(null), [abiertos, setAbiertos] = useState({});

  const calcular = (form, registrar = true) => {
    const v = validarTentativa(db, form.d0, doc, hoyEf);
    if (!v.ok) { toast(v.txt, 'e'); return; }
    const r = recomendar(db, { curso: form.curso, tipo: form.tipo, peso: +form.peso, d0: form.d0, nombre: form.nombre, docente: doc, excluir: form.excluir }, prm, hoyEf);
    setR(r); setSel(r.mejor || null); setPaso(null); setAbiertos({});
    if (registrar) dispatch({ type: 'EJEC_ADD', ejec: { fuente: caso ? 'archivo .txt (caso del documento)' : 'registro de actividad', curso: r.q.curso, cursoNombre: cursoDe(db, r.q.curso).corto,
      actividad: r.q.nombre || '(sin nombre)', tipo: r.q.tipo, peso: r.q.peso, d0: r.q.d0, mejor: r.mejor, costo: r.mejor ? r.dj.dist.F : null, estudiantes: r.S.length,
      alternativas: r.cand.map((c) => [c.d, +c.costo.toFixed(3), Math.round(c.despues), c.nsob]), excluidos: Object.entries(r.excl) } });
  };

  // Entrada desde «Cambiar fecha» en Mis cursos
  useEffect(() => {
    let id = null; try { id = sessionStorage.getItem('cca_editar'); sessionStorage.removeItem('cca_editar'); } catch { /* sin storage */ }
    const a = id && dbReal.acts.find((x) => x.id === id); if (!a) return;
    const form = { curso: a.curso, tipo: a.tipo, nombre: a.nombre, peso: a.peso, d0: a.fecha < state.hoy ? state.hoy : a.fecha, excluir: id, crearEnc: false };
    setF(form);
    const v = validarTentativa(dbReal, form.d0, user, state.hoy);
    if (v.ok) setR(recomendar(dbReal, { ...form, peso: +form.peso, docente: user }, prm, state.hoy));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si cambia un parámetro con resultados en pantalla, se recalcula al instante
  useEffect(() => {
    if (!R) return;
    const r = recomendar(db, R.q, prm, hoyEf); setR(r); setSel((s) => (s && r.por[s] ? s : r.mejor || null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prm]);

  const set = (k, v, reset = true) => { setF((x) => ({ ...x, [k]: v })); if (reset) { setR(null); setPaso(null); } };
  const ed = f.excluir ? db.acts.find((a) => a.id === f.excluir) : null;
  const curso = cursosDoc.includes(f.curso) ? f.curso : cursosDoc[0];
  const S = curso ? matriculados(db, curso) : [];
  const v = f.d0 ? validarTentativa(db, f.d0, doc, hoyEf) : null;
  const s1 = !!(curso && f.tipo && f.nombre), s2 = !!f.peso, s3 = !!(v && v.ok);
  const actStep = !s1 ? 1 : !s2 ? 2 : !s3 ? 3 : !R ? 4 : 5;
  const okCaso = caso && R ? coincideCaso(R) : null;

  const cargarCaso = () => { const c = construirCaso(casoTxt); const form = { curso: 'IHC', tipo: 'practica', nombre: 'Práctica calificada 2', peso: 4, d0: '2026-11-18', excluir: null, crearEnc: false };
    dispatch({ type: 'RESET_PRM' }); setCaso(c); setF(form);
    const r = recomendar(c, { ...form, docente: 'DC' }, { ...prm, W: 2, lambda: 5, beta: 1, mu: 20, K: 10, G: 3 }, null); setR(r); setSel(r.mejor); setPaso(null); setAbiertos({}); };
  const salirCaso = () => { setCaso(null); setR(null); setF(vacio(misCursos(state)[0])); };
  const nuevo = () => { setF(vacio(curso)); setR(null); };

  const confirmar = (fecha) => {
    const val = validarTentativa(db, fecha, doc, hoyEf);
    if (!val.ok || val.feriado) return toast('No se puede confirmar: ' + (val.feriado ? 'la fecha es feriado.' : val.txt), 'e');
    const K = prm.K, m0 = mapaPuntos(db), antes = cargaGrupo(m0, S, fecha, K);
    const previa = ed ? ed.fecha : null;
    if (ed && previa === fecha) { toast('Se mantiene la fecha: no hay cambios.'); setR(null); return; }
    // Copia del semestre con el cambio aplicado, para calcular la carga "después"
    const db2 = structuredClone(db);
    if (ed) db2.acts.find((a) => a.id === ed.id).fecha = fecha; else db2.acts.push({ id: 'tmp', curso, nombre: f.nombre, tipo: f.tipo, fecha, peso: +f.peso });
    const m1 = mapaPuntos(db2), despues = cargaGrupo(m1, S, fecha, K);
    if (caso) setCaso(db2);
    else {
      const dias = diasHabiles(db, addDays(fecha, -7), 11);
      dispatch({ type: 'ACT_CONFIRM', form: { ...f, curso, fecha }, etiqueta: fecha === R.mejor ? '(fecha recomendada)' : fecha === f.d0 ? '(su fecha tentativa)' : '',
        ultimo: { curso, fecha, dias, antes: dias.map((d) => cargaGrupo(m0, S, d, K)), despues: dias.map((d) => cargaGrupo(m1, S, d, K)) } });
    }
    toast(`✔ Cronogramas de ${S.length} estudiantes actualizados · ${fmt(fecha)}: ${pc(antes)} → ${pc(despues)}${previa ? ` · ${fmt(previa)} liberado` : ''}`);
    setR(null); setF(vacio(curso));
  };

  if (!cursosDoc.length) return <><Titulo>Registrar actividad y recomendación de fecha</Titulo><Msg nivel="w">No tiene cursos asignados en el semestre {state.activo}.</Msg></>;

  const stp = (i, t, ok) => <div key={i} className={`flex-1 text-center text-xs px-2 py-1 rounded ${ok ? 'bg-emerald-100 text-emerald-800' : actStep === i ? 'bg-blue-100 text-blue-800 font-semibold' : 'bg-slate-100 text-slate-500'}`}><b>{ok ? '✓' : i}</b> {t}</div>;
  const prmIn = (k, lab) => <Field key={k} label={lab}><input type="number" className={inputCls} value={prm[k]} onChange={(e) => dispatch({ type: 'SET_PRM', k, valor: e.target.value })} /></Field>;
  const tentValida = R && !R.excl[R.q.d0] && R.por[R.q.d0], sinCand = R && !R.cand.length, selOk = sel && R?.por[sel];

  return (
    <>
      <Titulo sub="Mecanismo 1 · Dijkstra en tiempo real · se ejecuta cuando usted elige una fecha tentativa. La recomendación es informativa: usted decide.">Registrar actividad y recomendación de fecha</Titulo>
      {caso ? (
        <Msg nivel="i"><b>Caso del documento</b> (leído de demo_caso_documento.txt): grupo de IHC con 5 estudiantes, semana del 16 al 20/11, «Práctica calificada 2», peso 4, fecha tentativa miércoles. Entorno aparte: no modifica el semestre. <Btn sm onClick={salirCaso}>Volver al semestre {state.activo}</Btn></Msg>
      ) : (
        <div className="flex flex-wrap items-center gap-3 mb-3"><Btn onClick={cargarCaso}>📄 Cargar caso del documento (.txt)</Btn>
          <span className="text-xs text-slate-500">Autotest: {autotest(casoTxt) ? <b className="text-emerald-700">✔ el motor reproduce los costos del documento (42/41/76/45/122)</b> : <b className="text-red-700">✖ no coincide</b>}</span></div>
      )}
      {ed && <Msg nivel="w"><b>Cambio de fecha</b> de «{ed.nombre}» ({cursoDe(db, ed.curso).corto}, peso {ed.peso}), fecha actual {fmtL(ed.fecha)}. El peso se conserva; para el cálculo se descuenta esta actividad de su día actual. <Btn sm onClick={nuevo}>Cancelar cambio</Btn></Msg>}
      <div className="flex gap-1 mb-3">{stp(1, 'Curso, tipo y nombre', s1)}{stp(2, 'Peso 1–5', s2)}{stp(3, 'Fecha tentativa', s3)}{stp(4, 'Calcular (Dijkstra)', !!R)}{stp(5, 'Decidir y confirmar', false)}</div>
      <Card kind="dj">
        <div className="grid md:grid-cols-4 gap-3">
          <Field label="1 · Curso (solo sus cursos)"><select className={inputCls} disabled={!!ed} value={curso} onChange={(e) => set('curso', e.target.value)}>{cursosDoc.map((c) => <option key={c} value={c}>{cursoDe(db, c).nombre}</option>)}</select></Field>
          <Field label="Tipo"><select className={inputCls} disabled={!!ed} value={f.tipo} onChange={(e) => set('tipo', e.target.value)}>{(ed && !TIPOS_REG.includes(f.tipo) ? [f.tipo] : TIPOS_REG).map((t) => <option key={t} value={t}>{TIPOS[t]}</option>)}</select></Field>
          <Field label="Nombre de la actividad"><input className={inputCls} disabled={!!ed} value={f.nombre} placeholder="p. ej. Práctica calificada" onChange={(e) => set('nombre', e.target.value, false)} /></Field>
          <Field label="3 · Fecha tentativa d₀"><input type="date" className={inputCls} value={f.d0} min={db.sem.inicio} max={db.sem.fin} onChange={(e) => set('d0', e.target.value)} /></Field>
        </div>
        <div className="mt-3"><div className="text-xs font-medium text-slate-600 mb-1">2 · Peso (exigencia para el estudiante)</div>
          <div className="grid grid-cols-5 gap-2">{PESOS.map((x) => (
            <button key={x.p} type="button" disabled={!!ed} onClick={() => set('peso', x.p)} className={`border rounded-lg p-2 text-xs text-left disabled:opacity-50 ${+f.peso === x.p ? 'border-unsa-guinda bg-rose-50 ring-1 ring-unsa-guinda' : 'bg-white'}`}>
              <b className="text-base">{x.p}</b> {x.n}<div className="text-slate-500 hidden md:block">{x.e}</div></button>))}</div></div>
        {v && <Msg nivel={v.nivel}>{v.txt}</Msg>}
        {!caso && !ed && ENCUESTA_TIPO[f.tipo] && (
          <label className="text-xs flex items-center gap-2 mt-2"><input type="checkbox" checked={f.crearEnc} onChange={(e) => setF({ ...f, crearEnc: e.target.checked })} />
            Al confirmar, crear y publicar la encuesta de carga (se abre {f.tipo === 'examen' ? prm.antExamen : prm.antTrabajo} días antes de la actividad)</label>
        )}
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <Btn variant="pri" disabled={!(s1 && s2 && s3)} onClick={() => calcular({ ...f, curso })}>4 · Calcular recomendación (Dijkstra)</Btn>
          <span className="text-xs text-slate-500">Estudiantes analizados: <b>{S.length}</b> (matriculados en {cursoDe(db, curso).corto}; sus cargas incluyen sus otros cursos) · Días disponibles del docente: {docDisp(db, doc).map((i) => DIAS[i]).join(', ')}</span>
        </div>
      </Card>
      <details className="bg-white border border-slate-200 rounded-xl p-3 mb-4"><summary className="cursor-pointer font-semibold text-sm">Parámetros del modelo</summary>
        <Msg nivel="w">Valores de prueba, falta calibrarlos con el grupo. Si cambia un valor con resultados en pantalla, se recalcula al instante.</Msg>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {prmIn('W', 'Ventana W (± días hábiles)')}{prmIn('lambda', 'λ · alejarse de d₀')}{prmIn('beta', 'β · adelantar')}{prmIn('mu', 'μ · por estudiante sobrecargado')}{prmIn('K', 'K · capacidad diaria (pts)')}
          {prmIn('G', 'G · separación entre exámenes (semanas)')}{prmIn('verde', 'Umbral amarillo desde (%)')}{prmIn('rojo', 'Umbral rojo desde (%)')}{prmIn('antExamen', 'Encuesta examen: días antes (3–7)')}{prmIn('antTrabajo', 'Encuesta trabajo: días antes (2–3)')}
        </div>
        <div className="mt-2"><Btn sm onClick={() => { dispatch({ type: 'RESET_PRM' }); toast('Parámetros restaurados a los valores iniciales'); }}>Restaurar valores iniciales</Btn></div>
      </details>

      {R && (
        <>
          <Card kind="dj" title={<>Alternativas ordenadas por costo {okCaso === true && <Badge kind="impl">✔ Coincide con el documento</Badge>}{okCaso === false && <Badge kind="pend">✖ No coincide con el documento (¿parámetros modificados?)</Badge>}</>}>
            {sinCand ? <Msg nivel="e"><b>No hay ninguna fecha válida en la ventana ±{R.prm.W} días hábiles.</b> El sistema conserva su fecha tentativa ({fmtL(R.q.d0)}) y no inventa una propuesta.</Msg> : (
              <Tabla><thead><tr><th></th><th>Día</th><th>Carga actual del grupo</th><th>Carga resultante</th><th>Sobrecargados</th><th className="text-right">Costo</th><th>Etiqueta</th></tr></thead>
                <tbody>{R.cand.map((c) => (
                  <Fragment key={c.d}>
                    <tr onClick={() => setSel(c.d)} className={`cursor-pointer ${sel === c.d ? 'bg-blue-50' : 'hover:bg-slate-50'}`}>
                      <td><Btn sm onClick={(e) => { e.stopPropagation(); setAbiertos({ ...abiertos, [c.d]: !abiertos[c.d] }); }}>{abiertos[c.d] ? '▾' : '▸'}</Btn></td>
                      <td className="whitespace-nowrap"><b>{fmtL(c.d)}</b></td>
                      <td>{pc(c.antes)} <Semaforo t={tono(prm, c.antes)} /></td><td><b>{pc(c.despues)}</b> <Semaforo t={tono(prm, c.despues)} /></td>
                      <td>{c.nsob ? <b className="text-red-700">{c.nsob}</b> : 0}</td><td className="text-right"><b>{r1(c.costo)}</b></td>
                      <td>{c.d === R.mejor && <Badge kind="star">★ Recomendada</Badge>} {c.tentativa && <Badge kind="tent">Su fecha tentativa</Badge>}</td></tr>
                    {abiertos[c.d] && <tr><td /><td colSpan="6"><Desglose R={R} c={c} /></td></tr>}</Fragment>
                ))}</tbody></Tabla>
            )}
            {Object.keys(R.excl).length > 0 && <p className="text-xs text-slate-500 mt-1">Días excluidos (su nodo no se crea): {Object.entries(R.excl).map(([d, r]) => `${fmt(d)} – ${r}`).join(' · ')}</p>}
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <Btn disabled={!(tentValida || (sinCand && !R.excl[R.q.d0]))} onClick={() => confirmar(R.q.d0)}>Mantener mi fecha tentativa ({fmt(R.q.d0)})</Btn>
              <span className="text-xs text-slate-500">Elegir otra alternativa: clic en una fila o en un nodo del grafo.</span>
              <Btn variant="ok" disabled={!selOk} onClick={() => confirmar(sel)}>✔ Confirmar fecha{selOk ? ': ' + fmt(sel) : ''}</Btn>
            </div>
            {R.excl[R.q.d0] && <Msg nivel="w">Su fecha tentativa no está disponible ({R.excl[R.q.d0]}); solo se puede confirmar una fecha válida.</Msg>}
          </Card>
          {!sinCand && (
            <>
              <div className="grid lg:grid-cols-2 gap-4">
                <Card kind="dj" title="Carga del grupo por día: antes vs. después">
                  <Barras prm={prm} data={R.ventana.map((d) => (R.por[d] ? { d, v: R.por[d].antes, v2: R.por[d].despues, hl: d === sel } : { d, nd: R.excl[d] }))} /></Card>
                <Card kind="dj" title="Grafo de fechas candidatas"><GrafoSVG R={R} k={paso} sel={sel} onSel={setSel} prm={prm} /></Card>
              </div>
              <Pasos R={R} k={paso} setK={setPaso} />
            </>
          )}
        </>
      )}
    </>
  );
}

function Desglose({ R, c }) {
  const p = R.q.peso, P = R.prm;
  return <Formula>{`costo(d) = Δ(d) + λ·|d−d₀| + β·p·máx(0, d₀−d) + μ·N_sob(d)
Δ = promedio[(C+p)² − C²] = 2·p·Cm + p² = 2·${p}·${r2(c.Cm)} + ${p * p} = ${r2(c.delta)}
λ·|d−d₀| = ${P.lambda}·${c.dd} = ${r2(c.lam)}
β·p·máx(0, d₀−d) = ${P.beta}·${p}·${Math.max(0, wdIndex(R.q.d0) - wdIndex(c.d))} = ${r2(c.adel)}
μ·N_sob = ${P.mu}·${c.nsob} = ${r2(c.mus)}       (N_sob = estudiantes con C+p > K = ${P.K})
costo = ${r2(c.delta)} + ${r2(c.lam)} + ${r2(c.adel)} + ${r2(c.mus)} = ${r2(c.costo)}`}</Formula>;
}

function Pasos({ R, k, setK }) {
  const steps = R.dj.steps, lab = (n) => (n === 'O' || n === 'F' ? n : fmt(n)), dv = (x) => (x === Infinity ? '∞' : r1(x));
  return (
    <Card kind="dj" title="Recorrido paso a paso de Dijkstra" right={<span className="text-xs text-slate-500">(cola de prioridad con montículo binario; aristas con costo ≥ 0)</span>}>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <Btn sm disabled={k === 0} onClick={() => setK(k == null ? 0 : k - 1)}>◀ Anterior</Btn>
        <Btn sm variant="pri" disabled={k === steps.length - 1} onClick={() => setK(k == null ? 0 : k + 1)}>Paso siguiente ▶</Btn>
        <Btn sm onClick={() => setK(null)}>Ver todo</Btn>
        <span className="text-xs text-slate-500">{k == null ? 'Mostrando el resultado final' : `Paso ${k + 1} de ${steps.length}`}</span>
      </div>
      <Tabla><thead><tr><th>Paso</th><th>Nodo extraído</th><th>Actualizaciones</th><th>Cola de prioridad tras el paso</th></tr></thead>
        <tbody>{steps.map((s, i) => (
          <tr key={i} style={{ opacity: k != null && i > k ? 0.35 : 1, background: k === i ? '#FFF8DC' : undefined }}>
            <td>{i + 1}</td><td><b>{lab(s.u)}</b> ({dv(s.du)})</td>
            <td>{s.u === 'F' ? <b>Costo mínimo encontrado: {dv(s.du)}</b> : s.ups.map((u) => (u.ok ? `${lab(u.v)} = ${dv(u.nd)}${s.u !== 'O' ? ' (pred. ' + lab(s.u) + ')' : ''}` : `${lab(u.v)}: ${dv(u.nd)} no mejora ${dv(u.old)}`)).join(', ') || '—'}</td>
            <td>{s.cola.map(([n, d]) => lab(n) + ' ' + dv(d)).join(', ') || 'vacía'}</td></tr>))}</tbody></Tabla>
      <p className="text-xs text-slate-500 mt-1">Camino: {R.path.map(lab).join(' → ')} · costo mínimo dist(F) = {dv(R.dj.dist.F)}.</p>
    </Card>
  );
}
