import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { misCursos, cursoDe, nombreUsuario } from '../state/selectors.js';
import { estadoEnc, statsEnc, lecturaVm, fechasEncuesta, matriculados, mapaPuntos, cargaGrupo, afecta, validISO, addDays, fmt, fmtL, fmtF, TIPOS, tono } from '../core/index.js';
import { PREG_BASE } from '../state/seed.js';
import { Titulo, Card, Btn, Msg, Badge, Tabla, Field, Chips, inputCls, Kpi, Kpis, Peso, Dot, Semaforo, Vacio, descargarTexto, pc, r2 } from '../components/ui.jsx';

const ETQ = { borrador: 'Borrador', programada: 'Publicada', abierta: 'Abierta', cerrada: 'Cerrada' };
export function BadgeEnc({ e, hoy }) {
  const s = estadoEnc(e, hoy);
  return <Badge kind={s === 'abierta' ? 'impl' : s === 'programada' ? 'dj' : s === 'borrador' ? 'tent' : 'reem'}>{s === 'programada' ? 'Se abre el ' + fmt(e.apertura) : ETQ[s]}</Badge>;
}

export default function Encuestas({ irA }) {
  const { rol } = useApp();
  return rol === 'docente' ? <EncDocente irA={irA} /> : rol === 'coord' ? <EncCoord /> : <EncEstudiante />;
}

function DistBarras({ dist }) {
  const mx = Math.max(1, ...dist);
  return (
    <svg className="chart" viewBox="0 0 260 120" width="260">
      {dist.map((c, i) => { const hh = (80 * c) / mx, x = 20 + i * 46; return <g key={i}><rect x={x} y={95 - hh} width="32" height={hh} fill={i >= 3 ? '#781D32' : '#D6B4BD'} rx="2"><title>{`Valor ${i + 1}: ${c} respuesta(s)`}</title></rect><text x={x + 16} y={90 - hh} textAnchor="middle">{c}</text><text x={x + 16} y="110" textAnchor="middle">{i + 1}</text></g>; })}
    </svg>
  );
}

/** Resultados: promedio Vm, distribución, lectura de referencia y contraste con el cronograma. No ejecuta Dijkstra ni cambia fechas. */
export function Resultados({ e, contraste, onCoordinar, min }) {
  const { state, db } = useApp();
  const s = statsEnc(db, e), lec = lecturaVm(s.vm), hoy = state.hoy;
  if (min && s.n < min) return <p className="text-xs text-stone-500">Por privacidad, los resultados agregados se muestran desde {min} respuestas (hay {s.n}).</p>;
  const a = contraste && e.actId && db.acts.find((x) => x.id === e.actId);
  const porPreg = e.preguntas.map((q) => {
    const vals = e.respuestas.map((r) => r[q.id]).filter((v) => v !== undefined && v !== '');
    if (q.tipo === 'escala') { const nums = vals.map(Number); return { q, n: nums.length, prom: nums.length ? nums.reduce((x, y) => x + y, 0) / nums.length : 0, dist: [1, 2, 3, 4, 5].map((k) => nums.filter((x) => x === k).length) }; }
    if (q.tipo === 'opcion') return { q, n: vals.length, conteo: q.opciones.map((o) => vals.filter((v) => v === o).length) };
    return { q, n: vals.length, textos: vals };
  });
  const nivel = { baja: 'o', moderada: 'w', alta: 'e' }[lec.nivel];
  return (
    <div>
      <Kpis><Kpi valor={s.n ? r2(s.vm) : '—'} label="Promedio Vm (pregunta base)" /><Kpi valor={`${s.n}/${s.N}`} label="Respuestas / matriculados" /><Kpi valor={pc(100 * s.part)} label="Participación" /><Kpi valor={s.n ? Math.round((100 * s.alt) / s.n) + ' %' : '—'} label="Valoran 4 o 5" /></Kpis>
      {s.n > 0 && <Msg nivel={nivel}><b>Lectura de referencia (guía, no automática):</b> {lec.t} <span className="text-xs">· 1,0–2,4 baja · 2,5–3,4 moderada · 3,5–5,0 elevada</span></Msg>}
      <div className="grid md:grid-cols-2 gap-4">{porPreg.map((p, i) => (
        <div key={p.q.id}><b className="text-xs">{i + 1}. {p.q.texto}</b><div className="mt-1">
          {p.q.tipo === 'escala' && <><DistBarras dist={p.dist} /><span className="text-xs text-stone-500">Promedio {p.n ? r2(p.prom) : '—'} · {p.n} respuestas</span></>}
          {p.q.tipo === 'opcion' && <table><tbody>{p.q.opciones.map((o, j) => <tr key={o}><td className="text-xs">{o}</td><td style={{ width: '55%' }}><div className="bg-stone-200 rounded h-2"><div className="bg-unsa-guinda h-2 rounded" style={{ width: `${p.n ? (100 * p.conteo[j]) / p.n : 0}%` }} /></div></td><td className="text-xs">{p.conteo[j]}</td></tr>)}</tbody></table>}
          {p.q.tipo === 'texto' && (p.textos.length ? <ul className="list-disc pl-5 text-xs">{p.textos.map((t, j) => <li key={j}>{t}</li>)}</ul> : <p className="text-xs text-stone-500">Sin comentarios.</p>)}
        </div></div>))}</div>
      {a && (() => {
        const m = mapaPuntos(db), S = matriculados(db, e.curso), G = cargaGrupo(m, S, a.fecha, state.prm.K), otras = db.acts.filter((x) => x.fecha === a.fecha);
        return <Card kind="dj" className="mt-3" title={`Contrastar con el cronograma · ${fmtL(a.fecha)}`}>
          <p className="text-sm">Carga del grupo ese día: <b>{pc(G)}</b> <Semaforo t={tono(state.prm, G)} /></p>
          <Tabla><tbody>{otras.map((x) => <tr key={x.id}><td className="text-xs"><Dot color={cursoDe(db, x.curso).color} />{cursoDe(db, x.curso).corto} · {x.nombre}</td><td><Peso p={x.peso} /></td><td className="text-xs text-stone-500">{S.filter((s2) => afecta(x, s2, db)).length} de {S.length} est.</td></tr>)}</tbody></Tabla>
          {onCoordinar && <Btn variant="pri" className="mt-2" disabled={a.fecha <= hoy} onClick={() => onCoordinar(a.id)}>Coordinar cambio de fecha (acción manual)</Btn>}
        </Card>;
      })()}
      <p className="text-xs text-stone-500 mt-2">La encuesta no ejecuta Dijkstra ni cambia fechas por sí sola. Las respuestas son anónimas: se registra quién participó, no qué respondió.</p>
    </div>
  );
}

function reporte(db, e, hoy) {
  const s = statsEnc(db, e);
  return [`RESULTADOS · ${e.titulo}`, `Curso: ${cursoDe(db, e.curso).nombre} · ${fmtF(e.apertura)}–${fmtF(e.cierre)} · estado ${estadoEnc(e, hoy)}`, `Respuestas: ${s.n} de ${s.N} (${pc(100 * s.part)})`, `Promedio Vm: ${s.n ? s.vm.toFixed(2) : '—'} · valoran 4 o 5: ${s.alt}`, `Distribución 1–5: ${s.dist.join(' / ')}`].join('\n');
}

/* ---------- Docente ---------- */
function EncDocente({ irA }) {
  const { state, dispatch, db, toast, confirmar } = useApp();
  const mc = misCursos(state), hoy = state.hoy, prm = state.prm;
  const [E, setE] = useState(null), [ver, setVer] = useState(null);
  const es = db.encuestas.filter((e) => mc.includes(e.curso));
  const nueva = (curso, actId = '') => {
    const base = { curso: curso || mc[0], actId: '', titulo: '', apertura: hoy, cierre: addDays(hoy, 3), preguntas: [{ ...PREG_BASE }] };
    if (actId) { const a = db.acts.find((x) => x.id === actId), f = fechasEncuesta(a, prm); Object.assign(base, { actId, titulo: `Carga académica – ${a.nombre}`, apertura: f.apertura < hoy ? hoy : f.apertura, cierre: f.cierre }); }
    setE(base); setVer(null);
  };
  const setAct = (aid) => { if (!aid) return setE({ ...E, actId: '' }); const a = db.acts.find((x) => x.id === aid), f = fechasEncuesta(a, prm); setE({ ...E, actId: aid, titulo: `Carga académica – ${a.nombre}`, apertura: f.apertura < hoy ? hoy : f.apertura, cierre: f.cierre }); };
  const addPreg = (tipo) => { const n = 1 + Math.max(1, ...E.preguntas.map((q) => +q.id.slice(1))); setE({ ...E, preguntas: [...E.preguntas, { id: 'q' + n, tipo, texto: '', ...(tipo === 'opcion' ? { opciones: ['', ''] } : {}) }] }); };
  const setPreg = (i, patch) => setE({ ...E, preguntas: E.preguntas.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  const guardar = (publicar) => {
    if (!mc.includes(E.curso)) return toast('Solo puede crear encuestas de sus cursos', 'e');
    if (!E.titulo.trim()) return toast('Ingrese un título', 'e');
    if (!validISO(E.apertura) || !validISO(E.cierre)) return toast('Fechas de apertura y cierre inválidas', 'e');
    if (E.apertura >= E.cierre) return toast('La apertura debe ser anterior al cierre', 'e');
    const preguntas = E.preguntas.map((q) => ({ ...q }));
    for (const q of preguntas) {
      if (!String(q.texto).trim()) return toast('Hay una pregunta sin texto', 'e');
      if (q.tipo === 'opcion') { q.opciones = q.opciones.map((o) => String(o).trim()).filter(Boolean); if (q.opciones.length < 2) return toast('Las preguntas de opción múltiple necesitan al menos 2 opciones', 'e'); }
    }
    if (publicar && E.cierre <= hoy) return toast('La fecha de cierre ya pasó', 'e');
    if (publicar && E.actId && db.encuestas.some((x) => x.actId === E.actId && x.id !== E.editId && x.estado !== 'borrador')) return toast('Ya existe una encuesta publicada para esa actividad', 'e');
    if (dispatch({ type: 'ENC_SAVE', enc: { ...E, preguntas }, publicar, quien: nombreUsuario(state) })) {
      toast(publicar ? `«${E.titulo.trim()}» quedó publicada para ${matriculados(db, E.curso).length} estudiantes de ${cursoDe(db, E.curso).corto}. Se abre el ${fmt(E.apertura)}.` : `«${E.titulo.trim()}» se guardó como borrador. Puede editarla y publicarla cuando quiera.`, 'o', publicar ? 'Encuesta publicada' : 'Borrador guardado'); setE(null);
    }
  };
  const publicar = (e) => {
    if (e.cierre <= hoy) return toast('La fecha de cierre ya pasó: edite el borrador', 'e');
    if (e.actId && db.encuestas.some((x) => x.actId === e.actId && x.id !== e.id && x.estado !== 'borrador')) return toast('Ya existe una encuesta publicada para esa actividad', 'e');
    if (dispatch({ type: 'ENC_PUBLISH', id: e.id })) toast(`«${e.titulo}» quedó publicada. Se abre el ${fmt(e.apertura)}.`, 'o', 'Encuesta publicada');
  };
  const cerrarEnc = async (e) => {
    if (!(await confirmar({ titulo: '¿Cerrar la encuesta ahora?', txt: `«${e.titulo}» dejará de aceptar respuestas.`, okTxt: 'Cerrar encuesta' }))) return;
    if (dispatch({ type: 'ENC_CLOSE', id: e.id })) toast(`«${e.titulo}» ya no acepta respuestas.`, 'o', 'Encuesta cerrada');
  };
  const eliminarEnc = async (e) => {
    if (!(await confirmar({ titulo: '¿Eliminar la encuesta?', txt: `Se eliminará «${e.titulo}». Esta acción no se puede deshacer.`, okTxt: 'Eliminar', danger: true }))) return;
    if (dispatch({ type: 'ENC_DELETE', id: e.id })) toast(`«${e.titulo}» se eliminó.`, 'o', 'Encuesta eliminada');
  };
  const acts = E ? db.acts.filter((a) => a.curso === E.curso && a.fecha > hoy).sort((a, b) => a.fecha.localeCompare(b.fecha)) : [];
  const v = ver && es.find((e) => e.id === ver);
  const coordinar = (aid) => { try { sessionStorage.setItem('cca_editar', aid); } catch { /* */ } irA('registrar'); };
  return (
    <>
      <Titulo sub="Mecanismo 2 · Percepción de carga · independiente de Dijkstra. Usted crea, configura y publica; el sistema la abre y cierra en las fechas indicadas, registra las respuestas y calcula los resultados.">Encuestas de carga</Titulo>
      {E ? (
        <Card kind="vt" title={E.editId ? 'Editar borrador' : 'Nueva encuesta'}>
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="Curso" className="md:col-span-2"><Chips valor={E.curso} onChange={(c) => setE({ ...E, curso: c, actId: '' })} opciones={mc.map((c) => ({ v: c, label: cursoDe(db, c).corto }))} /></Field>
            <Field label="Actividad asociada (opcional)" className="md:col-span-2"><select className={inputCls} value={E.actId} onChange={(e) => setAct(e.target.value)}><option value="">— Sin actividad asociada —</option>{acts.map((a) => <option key={a.id} value={a.id}>{fmt(a.fecha)} · {a.nombre} ({TIPOS[a.tipo]})</option>)}</select></Field>
            <Field label="Título" className="md:col-span-2"><input className={inputCls} value={E.titulo} onChange={(e) => setE({ ...E, titulo: e.target.value })} /></Field>
            <Field label="Apertura"><input type="date" className={inputCls} value={E.apertura} onChange={(e) => setE({ ...E, apertura: e.target.value })} /></Field>
            <Field label="Cierre (no se aceptan respuestas desde este día)"><input type="date" className={inputCls} value={E.cierre} onChange={(e) => setE({ ...E, cierre: e.target.value })} /></Field>
          </div>
          <p className="text-xs text-stone-500 my-2">Regla sugerida: examen → se abre {prm.antExamen} días antes (rango 3–7); trabajo o entrega → {prm.antTrabajo} días antes (rango 2–3); cierra el día de la actividad.</p>
          <b className="text-sm">Preguntas</b>
          {E.preguntas.map((q, i) => (
            <div key={q.id} className="rounded-xl p-3 my-2 bg-stone-50">
              <div className="flex justify-between"><Badge kind={q.base ? 'vt' : 'tent'}>{q.base ? 'Obligatoria · escala 1–5 (base del promedio Vm)' : q.tipo === 'escala' ? 'Escala 1–5' : q.tipo === 'opcion' ? 'Opción múltiple' : 'Texto libre (opcional para el estudiante)'}</Badge>
                {!q.base && <Btn sm onClick={() => setE({ ...E, preguntas: E.preguntas.filter((_, j) => j !== i) })}>Quitar</Btn>}</div>
              <input className={inputCls + ' mt-1'} value={q.texto} placeholder="Texto de la pregunta" onChange={(e) => setPreg(i, { texto: e.target.value })} />
              {q.tipo === 'opcion' && <input className={inputCls + ' mt-1'} value={q.opciones.join('; ')} placeholder="Opciones separadas por punto y coma" onChange={(e) => setPreg(i, { opciones: e.target.value.split(';') })} />}
            </div>
          ))}
          <div className="flex flex-wrap gap-2 items-center"><span className="text-xs text-stone-500">Agregar:</span><Btn sm onClick={() => addPreg('escala')}>+ Escala 1–5</Btn><Btn sm onClick={() => addPreg('opcion')}>+ Opción múltiple</Btn><Btn sm onClick={() => addPreg('texto')}>+ Texto libre</Btn></div>
          <div className="flex gap-2 mt-3"><Btn onClick={() => guardar(false)}>Guardar borrador</Btn><Btn variant="vt" onClick={() => guardar(true)}>Publicar</Btn><Btn onClick={() => setE(null)}>Cancelar</Btn></div>
        </Card>
      ) : (
        <Card title={`Mis encuestas (${es.length})`} right={<Btn variant="vt" onClick={() => nueva()}>➕ Nueva encuesta</Btn>}>
          <Tabla><thead><tr><th>Curso</th><th>Encuesta</th><th>Periodo</th><th>Estado</th><th>Respuestas</th><th></th></tr></thead>
            <tbody>{es.map((e) => { const s = statsEnc(db, e), est = estadoEnc(e, hoy); return (
              <tr key={e.id}><td>{cursoDe(db, e.curso).corto}</td><td className="text-xs">{e.titulo}</td><td className="text-xs whitespace-nowrap">{fmt(e.apertura)} – {fmt(e.cierre)}</td><td><BadgeEnc e={e} hoy={hoy} /></td><td>{s.n}/{s.N}</td>
                <td className="whitespace-nowrap space-x-1">
                  {est === 'borrador' && <><Btn sm onClick={() => setE({ ...e, editId: e.id })}>Editar</Btn><Btn sm variant="vt" onClick={() => publicar(e)}>Publicar</Btn></>}
                  {est !== 'borrador' && <Btn sm onClick={() => setVer(e.id)}>Resultados</Btn>}
                  {(est === 'abierta' || est === 'programada') && <Btn sm onClick={() => cerrarEnc(e)}>Cerrar</Btn>}
                  {s.n === 0 && <Btn sm variant="danger" onClick={() => eliminarEnc(e)}>Eliminar</Btn>}</td></tr>); })}
              {!es.length && <tr><td colSpan="6" className="text-stone-500">Aún no hay encuestas.</td></tr>}</tbody></Tabla>
        </Card>
      )}
      {v && !E && <Card kind="vt" title={<>Resultados · {cursoDe(db, v.curso).corto} · {v.titulo} <BadgeEnc e={v} hoy={hoy} /></>} right={<Btn sm onClick={() => descargarTexto('resultados_encuesta.txt', reporte(db, v, hoy))}>⬇ Reporte (.txt)</Btn>}><Resultados e={v} contraste onCoordinar={coordinar} /></Card>}
    </>
  );
}

/* ---------- Coordinación (solo lectura) ---------- */
function EncCoord() {
  const { state, db } = useApp();
  const [ver, setVer] = useState(null), hoy = state.hoy, es = db.encuestas.filter((e) => e.estado !== 'borrador'), v = es.find((e) => e.id === ver);
  return (
    <>
      <Titulo sub="Vista de supervisión (solo lectura). Resultados agregados y anónimos.">Encuestas del semestre</Titulo>
      <Card><Tabla><thead><tr><th>Curso</th><th>Encuesta</th><th>Creada por</th><th>Periodo</th><th>Estado</th><th>Participación</th><th>Vm</th><th></th></tr></thead>
        <tbody>{es.map((e) => { const s = statsEnc(db, e); return <tr key={e.id}><td>{cursoDe(db, e.curso).corto}</td><td className="text-xs">{e.titulo}</td><td>{(db.docentes[e.creador] || { nombre: e.creador }).nombre}</td><td className="text-xs">{fmt(e.apertura)} – {fmt(e.cierre)}</td><td><BadgeEnc e={e} hoy={hoy} /></td><td>{s.n}/{s.N}</td><td>{s.n ? r2(s.vm) : '—'}</td><td><Btn sm onClick={() => setVer(e.id)}>Ver</Btn></td></tr>; })}
          {!es.length && <tr><td colSpan="8" className="text-stone-500">Aún no hay encuestas publicadas.</td></tr>}</tbody></Tabla></Card>
      {v && <Card kind="vt" title={<>{cursoDe(db, v.curso).corto} · {v.titulo} <BadgeEnc e={v} hoy={hoy} /></>}><Resultados e={v} contraste /></Card>}
    </>
  );
}

/* ---------- Estudiante / delegado ---------- */
function EncEstudiante() {
  const { state, dispatch, db, user, toast } = useApp();
  const mc = misCursos(state), hoy = state.hoy, [fl, setFl] = useState('todas'), [voto, setVoto] = useState({}), [fc, setFc] = useState('TODOS');
  const yoEst = db.estudiantes.find((x) => x.id === user), delDe = (yoEst && yoEst.delegadoDe) || [];
  const es = db.encuestas.filter((e) => e.estado !== 'borrador' && mc.includes(e.curso) && (fc === 'TODOS' || e.curso === fc)).sort((a, b) => a.cierre.localeCompare(b.cierre));
  const ver = es.filter((e) => fl === 'todas' || estadoEnc(e, hoy) === fl);
  const responder = (e) => {
    const r = voto[e.id] || {};
    if (estadoEnc(e, hoy) !== 'abierta') return toast('La encuesta no está abierta', 'e');
    if (!matriculados(db, e.curso).includes(user)) return toast('No estás matriculado/a en este curso', 'e');
    if (e.participantes.some((p) => p.sid === user)) return toast('Ya respondiste esta encuesta', 'e');
    if (!(r.q1 >= 1 && r.q1 <= 5)) return toast('Responde la pregunta obligatoria (escala 1–5)', 'e');
    for (const q of e.preguntas) if (q.tipo === 'escala' && !q.base && r[q.id] == null) return toast('Responde las preguntas de escala', 'e');
    const resp = {}; e.preguntas.forEach((q) => { if (r[q.id] != null && r[q.id] !== '') resp[q.id] = q.tipo === 'escala' ? +r[q.id] : String(r[q.id]).trim().slice(0, 300); });
    if (dispatch({ type: 'ENC_RESPOND', id: e.id, resp })) { setVoto({ ...voto, [e.id]: undefined }); toast('Tu respuesta se guardó de forma anónima. ¡Gracias por participar!', 'o', 'Respuesta enviada'); }
  };
  const set = (id, q, v) => setVoto({ ...voto, [id]: { ...(voto[id] || {}), [q]: v } });
  const mias = es.filter((e) => e.participantes.some((p) => p.sid === user));
  return (
    <>
      <Titulo sub="Responde considerando tus pendientes en todos tus cursos. Tus respuestas son anónimas; el sistema solo registra que participaste.">Encuestas de carga</Titulo>
      {delDe.length > 0 && <div className="mb-3"><div className="text-xs text-stone-500 mb-1.5">Filtrar por curso (eres delegado/a de {delDe.length}) · los delegados responden como cualquier estudiante, no crean encuestas</div>
        <Chips valor={fc} onChange={setFc} opciones={[{ v: 'TODOS', label: 'Todos mis cursos' }, ...delDe.map((c) => ({ v: c, label: cursoDe(db, c).corto }))]} /></div>}
      <div className="flex flex-wrap gap-2 mb-3">{[['todas', 'Todas'], ['abierta', 'Abiertas'], ['programada', 'Próximas'], ['cerrada', 'Cerradas']].map(([k, t]) => (
        <Btn key={k} sm variant={fl === k ? 'vt' : 'def'} onClick={() => setFl(k)}>{t} ({k === 'todas' ? es.length : es.filter((e) => estadoEnc(e, hoy) === k).length})</Btn>))}</div>
      {ver.map((e) => {
        const c = cursoDe(db, e.curso), ya = e.participantes.find((p) => p.sid === user), V = voto[e.id] || {}, a = e.actId && db.acts.find((x) => x.id === e.actId), est = estadoEnc(e, hoy);
        return (
          <Card key={e.id} kind="vt" title={<><Dot color={c.color} />{c.corto} · {e.titulo} <BadgeEnc e={e} hoy={hoy} /></>} right={<span className="text-xs text-stone-500">{a ? `${TIPOS[a.tipo]} el ${fmtL(a.fecha)} · ` : ''}abre {fmt(e.apertura)} · cierra {fmt(e.cierre)}</span>}>
            {ya ? <Msg nivel="o">✔ Ya respondiste el {fmtF(ya.fecha)}. Gracias: tu respuesta es anónima.</Msg>
              : est === 'abierta' ? <>
                {e.preguntas.map((q) => (
                  <div key={q.id} className="rounded-xl p-3 my-2 bg-stone-50"><b className="text-xs">{q.texto}{q.base ? ' *' : ''}</b>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {q.tipo === 'escala' && <>{[1, 2, 3, 4, 5].map((k) => <button key={k} type="button" onClick={() => set(e.id, q.id, k)} className={`w-9 h-9 rounded-xl font-bold ${V[q.id] === k ? 'bg-unsa-guinda text-white' : 'bg-stone-100 hover:bg-stone-200'}`}>{k}</button>)}<span className="text-xs text-stone-500">1 = muy baja · 5 = muy alta</span></>}
                      {q.tipo === 'opcion' && q.opciones.map((o) => <label key={o} className="text-xs whitespace-nowrap"><input type="radio" name={`${e.id}_${q.id}`} checked={V[q.id] === o} onChange={() => set(e.id, q.id, o)} /> {o}</label>)}
                      {q.tipo === 'texto' && <input className={inputCls + ' flex-1'} maxLength={300} placeholder="Opcional" value={V[q.id] || ''} onChange={(ev) => set(e.id, q.id, ev.target.value)} />}
                    </div></div>))}
                <Btn variant="vt" onClick={() => responder(e)}>Enviar respuesta</Btn></>
              : <p className="text-xs text-stone-500">{est === 'programada' ? 'Todavía no está abierta.' : 'La encuesta ya cerró y no respondiste.'}</p>}
          </Card>
        );
      })}
      {!ver.length && <p className="text-stone-500 text-sm">No hay encuestas en este filtro.</p>}
      <Card title={`Mis participaciones (${mias.length})`}>
        {mias.length ? <Tabla><thead><tr><th>Curso</th><th>Encuesta</th><th>Fecha de respuesta</th><th>Estado</th></tr></thead><tbody>{mias.map((e) => <tr key={e.id}><td>{cursoDe(db, e.curso).corto}</td><td>{e.titulo}</td><td>{fmtF(e.participantes.find((p) => p.sid === user).fecha)}</td><td><BadgeEnc e={e} hoy={hoy} /></td></tr>)}</tbody></Tabla>
          : <p className="text-xs text-stone-500">Aún no has respondido encuestas.</p>}
      </Card>
    </>
  );
}
