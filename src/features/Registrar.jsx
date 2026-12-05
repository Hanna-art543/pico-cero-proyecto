import { useState, useEffect, Fragment } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { misCursos, cursoDe } from '../state/selectors.js';
import {
  recomendar, validarTentativa, matriculados, mapaPuntos, cargaGrupo, diasHabiles, addDays, wdIndex, docDisp, DIAS, fmt, fmtL, TIPOS, PESOS, ENCUESTA_TIPO,
  construirCaso, coincideCaso, autotest, tono, validarLimite, mensajeLimite, fechasEncuesta,
} from '../core/index.js';
import casoTxt from '../data/demo_caso_documento.txt?raw';
import { Titulo, Card, Btn, Msg, Field, Chips, inputCls, Badge, Tabla, Formula, Semaforo, pc, r1, r2 } from '../components/ui.jsx';
import { Barras, GrafoSVG } from '../components/charts.jsx';

const TIPOS_REG = ['examen', 'sustitutorio', 'trabajo', 'tarea', 'practica', 'proyecto', 'otra'];
const vacio = (curso) => ({ curso, tipo: 'practica', nombre: '', peso: 0, d0: '', excluir: null, crearEnc: true });

export default function Registrar({ irA }) {
  const { state, dispatch, db: dbReal, user, toast, modal } = useApp();
  const [caso, setCaso] = useState(null);
  const db = caso || dbReal, doc = caso ? 'DC' : user, hoyEf = caso ? null : state.hoy, prm = state.prm;
  const cursosDoc = caso ? ['IHC'] : misCursos(state);
  const [f, setF] = useState(() => vacio(cursosDoc[0]));
  const [R, setR] = useState(null), [sel, setSel] = useState(null), [paso, setPaso] = useState(null), [abiertos, setAbiertos] = useState({});

  /** Máx. 3 exámenes + 1 sustitutorio por curso. Si no se puede, explica qué hacer en un modal. */
  const limiteOk = (cursoId, tipo, nombre, excluirId) => {
    const L = validarLimite(db, { curso: cursoId, tipo, nombre, excluirId });
    if (L.ok) return true;
    modal({ nivel: 'w', ...mensajeLimite(L, cursoDe(db, cursoId).corto), acciones: caso ? [] : [{ txt: 'Ir a Mis cursos', onClick: () => irA('miscursos') }] });
    return false;
  };

  const calcular = (form, registrar = true) => {
    const v = validarTentativa(db, form.d0, doc, hoyEf);
    if (!v.ok) { toast(v.txt, 'e', 'Fecha no válida'); return; }
    if (!form.excluir && !limiteOk(form.curso, form.tipo, form.nombre, null)) return;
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
  const okCaso = caso && R ? coincideCaso(R) : null;

  const elegirTipo = (t) => { if (!ed && !limiteOk(curso, t, f.nombre, null)) return; set('tipo', t); };
  const elegirCurso = (c) => {
    // Si el tipo actual es un examen y el otro curso ya está completo, se vuelve a «práctica» y se explica por qué.
    const L = validarLimite(db, { curso: c, tipo: f.tipo, nombre: f.nombre });
    if (!L.ok) { limiteOk(c, f.tipo, f.nombre, null); setF((x) => ({ ...x, curso: c, tipo: 'practica' })); setR(null); return; }
    set('curso', c);
  };

  const cargarCaso = () => { const c = construirCaso(casoTxt); const form = { curso: 'IHC', tipo: 'practica', nombre: 'Práctica calificada 2', peso: 4, d0: '2026-11-18', excluir: null, crearEnc: false };
    dispatch({ type: 'RESET_PRM' }); setCaso(c); setF(form);
    const r = recomendar(c, { ...form, docente: 'DC' }, { ...prm, W: 2, lambda: 5, beta: 1, mu: 20, K: 10, G: 3 }, null); setR(r); setSel(r.mejor); setPaso(null); setAbiertos({}); };
  const salirCaso = () => { setCaso(null); setR(null); setF(vacio(misCursos(state)[0])); };
  const nuevo = () => { setF(vacio(curso)); setR(null); };

  const confirmar = (fecha) => {
    const val = validarTentativa(db, fecha, doc, hoyEf);
    if (!val.ok || val.feriado) return toast(val.feriado ? 'La fecha elegida es feriado.' : val.txt, 'e', 'No se puede confirmar');
    const K = prm.K, m0 = mapaPuntos(db), antes = cargaGrupo(m0, S, fecha, K);
    const previa = ed ? ed.fecha : null;
    if (ed && previa === fecha) { setR(null); return toast('La actividad ya estaba en esa fecha, así que no se cambió nada.', 'i', 'Sin cambios'); }
    if (!ed && !limiteOk(curso, f.tipo, f.nombre, null)) return;
    // Copia del semestre con el cambio aplicado, para calcular la carga "después"
    const db2 = structuredClone(db);
    if (ed) db2.acts.find((a) => a.id === ed.id).fecha = fecha; else db2.acts.push({ id: 'tmp', curso, nombre: f.nombre, tipo: f.tipo, fecha, peso: +f.peso });
    const m1 = mapaPuntos(db2), despues = cargaGrupo(m1, S, fecha, K);
    const nombre = ed ? ed.nombre : f.nombre, conEnc = !caso && !ed && f.crearEnc && ENCUESTA_TIPO[f.tipo];
    if (caso) setCaso(db2);
    else {
      const dias = diasHabiles(db, addDays(fecha, -7), 11);
      const ok = dispatch({ type: 'ACT_CONFIRM', form: { ...f, curso, fecha }, etiqueta: fecha === R.mejor ? '(fecha recomendada)' : fecha === f.d0 ? '(su fecha tentativa)' : '',
        ultimo: { curso, fecha, dias, antes: dias.map((d) => cargaGrupo(m0, S, d, K)), despues: dias.map((d) => cargaGrupo(m1, S, d, K)) } });
      if (!ok) return;
    }
    const lineas = [`Cronogramas actualizados: ${S.length} estudiantes de ${cursoDe(db, curso).corto}`, `Carga del grupo el ${fmt(fecha)}: ${pc(antes)} → ${pc(despues)}`];
    if (previa) lineas.push(`${fmt(previa)} quedó libre`);
    if (conEnc) lineas.push(`Encuesta de carga publicada: se abre el ${fmt(fechasEncuesta({ tipo: f.tipo, fecha }, prm).apertura)}`);
    if (caso) lineas.push('Entorno de demostración: el semestre real no se modificó');
    modal({ nivel: 'o', titulo: ed ? 'Fecha actualizada' : 'Actividad publicada', txt: `«${nombre}» quedó programada para el ${fmtL(fecha)}.`, lineas });
    setR(null); setF(vacio(curso));
  };

  if (!cursosDoc.length) return <><Titulo>Registrar actividad</Titulo><Msg nivel="w">No tiene cursos asignados en el semestre {state.activo}.</Msg></>;

  const prmIn = (k, lab) => <Field key={k} label={lab}><input type="number" className={inputCls} value={prm[k]} onChange={(e) => dispatch({ type: 'SET_PRM', k, valor: e.target.value })} /></Field>;
  const tentValida = R && !R.excl[R.q.d0] && R.por[R.q.d0], sinCand = R && !R.cand.length, selOk = sel && R?.por[sel];

  return (
    <>
      <Titulo sub="Elija una fecha tentativa y el sistema le propondrá las fechas con menos carga para sus estudiantes. La decisión final es suya.">Registrar actividad</Titulo>
      {caso && <Msg nivel="i"><b>Caso del documento</b>: grupo de IHC, «Práctica calificada 2», peso 4. Es un entorno aparte y no modifica el semestre. <Btn sm onClick={salirCaso}>Volver al semestre {state.activo}</Btn></Msg>}
      {ed && <Msg nivel="i"><b>Cambio de fecha</b> de «{ed.nombre}» ({cursoDe(db, ed.curso).corto}, peso {ed.peso}), hoy en {fmtL(ed.fecha)}. <Btn sm onClick={nuevo}>Cancelar cambio</Btn></Msg>}
      <Card>
        <div data-tour="reg-form" className="space-y-5">
          <Field label="Curso"><Chips disabled={!!ed} valor={curso} onChange={elegirCurso} opciones={cursosDoc.map((c) => ({ v: c, label: cursoDe(db, c).corto }))} /></Field>
          <Field label="Tipo de actividad"><Chips disabled={!!ed} valor={f.tipo} onChange={elegirTipo} opciones={(ed && !TIPOS_REG.includes(f.tipo) ? [f.tipo] : TIPOS_REG).map((t) => ({ v: t, label: TIPOS[t] }))} /></Field>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Nombre"><input className={inputCls} disabled={!!ed} value={f.nombre} placeholder="p. ej. Práctica calificada 2" onChange={(e) => set('nombre', e.target.value, false)} /></Field>
            <div data-tour="reg-fecha"><Field label="Fecha tentativa"><input type="date" className={inputCls} value={f.d0} min={db.sem.inicio} max={db.sem.fin} onChange={(e) => set('d0', e.target.value)} /></Field>
              {v && !v.ok && <p className="text-xs text-red-700 mt-1.5">{v.txt}</p>}
              {v?.feriado && <p className="text-xs text-amber-700 mt-1.5">{v.txt}</p>}</div>
          </div>
          <Field label="Peso (exigencia para el estudiante)">
            <div className="grid grid-cols-5 gap-2">{PESOS.map((x) => (
              <button key={x.p} type="button" disabled={!!ed} title={x.e} onClick={() => set('peso', x.p)} className={`rounded-xl py-2 text-center transition-colors disabled:opacity-50 ${+f.peso === x.p ? 'bg-unsa-guinda text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}>
                <div className="text-base font-semibold leading-none">{x.p}</div><div className="text-[11px] mt-1 opacity-80">{x.n}</div></button>))}</div>
          </Field>
          {!caso && !ed && ENCUESTA_TIPO[f.tipo] && (
            <label className="text-sm text-stone-600 flex items-center gap-2"><input type="checkbox" className="accent-[#781D32]" checked={f.crearEnc} onChange={(e) => setF({ ...f, crearEnc: e.target.checked })} />
              Publicar también la encuesta de carga ({f.tipo === 'trabajo' || f.tipo === 'practica' || f.tipo === 'proyecto' ? prm.antTrabajo : prm.antExamen} días antes)</label>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <span data-tour="reg-calcular"><Btn variant="pri" disabled={!(s1 && s2 && s3)} onClick={() => calcular({ ...f, curso })}>Calcular recomendación</Btn></span>
            <span className="text-xs text-stone-400">{S.length} estudiantes analizados · docente disponible: {docDisp(db, doc).map((i) => DIAS[i]).join(', ')}</span>
          </div>
        </div>
      </Card>

      <details className="bg-white rounded-2xl p-5 mb-4">
        <summary className="cursor-pointer text-sm font-medium text-stone-700 flex justify-between">Opciones avanzadas <span className="text-stone-400">▾</span></summary>
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {prmIn('W', 'Ventana W (± días hábiles)')}{prmIn('lambda', 'λ · alejarse de d₀')}{prmIn('beta', 'β · adelantar')}{prmIn('mu', 'μ · por sobrecargado')}{prmIn('K', 'K · capacidad diaria')}
            {prmIn('G', 'G · separación entre exámenes (sem.)')}{prmIn('verde', 'Amarillo desde (%)')}{prmIn('rojo', 'Rojo desde (%)')}{prmIn('antExamen', 'Encuesta examen (días antes)')}{prmIn('antTrabajo', 'Encuesta trabajo (días antes)')}
          </div>
          <p className="text-xs text-stone-400">Valores de prueba, aún por calibrar con el grupo. Si cambia uno con resultados en pantalla, se recalcula al instante.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Btn sm onClick={() => { dispatch({ type: 'RESET_PRM' }); toast('Los parámetros volvieron a sus valores iniciales.', 'o', 'Parámetros restaurados'); }}>Restaurar valores iniciales</Btn>
            {!caso && <Btn sm onClick={cargarCaso}>Cargar caso del documento (.txt)</Btn>}
            <span className="text-xs text-stone-500">Autotest: {autotest(casoTxt) ? <b className="text-emerald-700">el motor reproduce el documento (42/41/76/45/122)</b> : <b className="text-red-700">no coincide</b>}</span>
          </div>
        </div>
      </details>

      {R && (
        <>
          <Card title={<>Alternativas ordenadas por costo {okCaso === true && <Badge kind="impl">Coincide con el documento</Badge>}{okCaso === false && <Badge kind="pend">No coincide con el documento</Badge>}</>}>
            {sinCand ? <Msg nivel="e"><b>No hay ninguna fecha válida en la ventana ±{R.prm.W} días hábiles.</b> El sistema conserva su fecha tentativa ({fmtL(R.q.d0)}) y no inventa una propuesta.</Msg> : (
              <Tabla><thead><tr><th></th><th>Día</th><th>Carga actual</th><th>Carga resultante</th><th>Sobrecargados</th><th className="text-right">Costo</th><th></th></tr></thead>
                <tbody>{R.cand.map((c) => (
                  <Fragment key={c.d}>
                    <tr onClick={() => setSel(c.d)} className={`cursor-pointer ${sel === c.d ? 'bg-unsa-guinda/5' : 'hover:bg-stone-50'}`}>
                      <td><Btn sm onClick={(e) => { e.stopPropagation(); setAbiertos({ ...abiertos, [c.d]: !abiertos[c.d] }); }}>{abiertos[c.d] ? '▾' : '▸'}</Btn></td>
                      <td className="whitespace-nowrap"><b>{fmtL(c.d)}</b></td>
                      <td>{pc(c.antes)} <Semaforo t={tono(prm, c.antes)} /></td><td><b>{pc(c.despues)}</b> <Semaforo t={tono(prm, c.despues)} /></td>
                      <td>{c.nsob ? <b className="text-red-700">{c.nsob}</b> : 0}</td><td className="text-right"><b>{r1(c.costo)}</b></td>
                      <td>{c.d === R.mejor && <Badge kind="star">Recomendada</Badge>} {c.tentativa && <Badge kind="tent">Su fecha</Badge>}</td></tr>
                    {abiertos[c.d] && <tr><td /><td colSpan="6"><Desglose R={R} c={c} /></td></tr>}</Fragment>
                ))}</tbody></Tabla>
            )}
            {Object.keys(R.excl).length > 0 && <p className="text-xs text-stone-400 mt-2">Días excluidos: {Object.entries(R.excl).map(([d, r]) => `${fmt(d)} – ${r}`).join(' · ')}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
              <Btn disabled={!(tentValida || (sinCand && !R.excl[R.q.d0]))} onClick={() => confirmar(R.q.d0)}>Mantener mi fecha ({fmt(R.q.d0)})</Btn>
              <div className="flex items-center gap-3"><span className="text-xs text-stone-400 hidden md:inline">Elija otra fila para cambiar la selección</span>
                <Btn variant="pri" disabled={!selOk} onClick={() => confirmar(sel)}>Confirmar fecha{selOk ? ': ' + fmt(sel) : ''}</Btn></div>
            </div>
            {R.excl[R.q.d0] && <p className="text-xs text-amber-700 mt-2">Su fecha tentativa no está disponible ({R.excl[R.q.d0]}); solo se puede confirmar una fecha válida.</p>}
          </Card>
          {!sinCand && (
            <details className="bg-white rounded-2xl p-5 mb-4">
              <summary className="cursor-pointer text-sm font-medium text-stone-700 flex justify-between">Ver el detalle del cálculo (gráficos y recorrido de Dijkstra) <span className="text-stone-400">▾</span></summary>
              <div className="mt-4">
                <div className="grid lg:grid-cols-2 gap-6">
                  <div><h4 className="text-sm font-medium text-stone-600 mb-2">Carga del grupo por día: antes vs. después</h4>
                    <Barras prm={prm} data={R.ventana.map((d) => (R.por[d] ? { d, v: R.por[d].antes, v2: R.por[d].despues, hl: d === sel } : { d, nd: R.excl[d] }))} /></div>
                  <div><h4 className="text-sm font-medium text-stone-600 mb-2">Grafo de fechas candidatas</h4><GrafoSVG R={R} k={paso} sel={sel} onSel={setSel} prm={prm} /></div>
                </div>
                <div className="mt-6"><Pasos R={R} k={paso} setK={setPaso} /></div>
              </div>
            </details>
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
    <div>
      <h4 className="text-sm font-medium text-stone-600 mb-2">Recorrido paso a paso de Dijkstra <span className="text-xs font-normal text-stone-400">(cola de prioridad con montículo binario; aristas con costo ≥ 0)</span></h4>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <Btn sm disabled={k === 0} onClick={() => setK(k == null ? 0 : k - 1)}>◀ Anterior</Btn>
        <Btn sm variant="pri" disabled={k === steps.length - 1} onClick={() => setK(k == null ? 0 : k + 1)}>Paso siguiente ▶</Btn>
        <Btn sm onClick={() => setK(null)}>Ver todo</Btn>
        <span className="text-xs text-stone-500">{k == null ? 'Mostrando el resultado final' : `Paso ${k + 1} de ${steps.length}`}</span>
      </div>
      <Tabla><thead><tr><th>Paso</th><th>Nodo extraído</th><th>Actualizaciones</th><th>Cola de prioridad tras el paso</th></tr></thead>
        <tbody>{steps.map((s, i) => (
          <tr key={i} style={{ opacity: k != null && i > k ? 0.35 : 1, background: k === i ? '#F5E6EA' : undefined }}>
            <td>{i + 1}</td><td><b>{lab(s.u)}</b> ({dv(s.du)})</td>
            <td>{s.u === 'F' ? <b>Costo mínimo encontrado: {dv(s.du)}</b> : s.ups.map((u) => (u.ok ? `${lab(u.v)} = ${dv(u.nd)}${s.u !== 'O' ? ' (pred. ' + lab(s.u) + ')' : ''}` : `${lab(u.v)}: ${dv(u.nd)} no mejora ${dv(u.old)}`)).join(', ') || '—'}</td>
            <td>{s.cola.map(([n, d]) => lab(n) + ' ' + dv(d)).join(', ') || 'vacía'}</td></tr>))}</tbody></Tabla>
      <p className="text-xs text-stone-500 mt-1">Camino: {R.path.map(lab).join(' → ')} · costo mínimo dist(F) = {dv(R.dj.dist.F)}.</p>
    </div>
  );
}
