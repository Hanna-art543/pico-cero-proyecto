import { useState } from 'react';
import PanelSilabo from '../components/Silabo.jsx';
import { claveArchivo, borrarArchivo } from '../state/archivos.js';
import { useApp } from '../state/AppContext.jsx';
import { parseTxt, parsePlan, validISO, fmtF, diff, infoPeriodo, nombrePeriodo, etiquetaCiclo, ROMANOS, ofertaDe, cursoDesdePlan } from '../core/index.js';
import sem2026B from '../data/semestre_2026B.txt?raw';
import sem2027A from '../data/semestre_2027A_prueba.txt?raw';
import caso from '../data/demo_caso_documento.txt?raw';
import feriadoTxt from '../data/demo_feriado_y_separacion.txt?raw';
import planEjemplo from '../data/plan_estudios.txt?raw';
import { colorCurso } from '../state/selectors.js';
import { Titulo, Card, Btn, Msg, Tabla, Field, inputCls, Badge, Chips, Vacio, descargarTexto } from '../components/ui.jsx';

const MUESTRAS = { 'semestre_2026B.txt': sem2026B, 'semestre_2027A_prueba.txt': sem2027A, 'demo_caso_documento.txt': caso, 'demo_feriado_y_separacion.txt': feriadoTxt };
const DIAS_SEM = [[1, 'Lun'], [2, 'Mar'], [3, 'Mié'], [4, 'Jue'], [5, 'Vie']];

/** Botón de selección múltiple (los Chips solo admiten una opción). */
const Toggle = ({ on, onClick, children }) => (
  <button type="button" onClick={onClick} className={`px-3 py-1.5 rounded-full text-sm transition-colors ${on ? 'bg-unsa-guinda text-white font-medium' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}>{children}</button>
);
const leerArchivo = (file, fn, onError) => { if (!file) return; const rd = new FileReader(); rd.onload = () => fn(file.name, String(rd.result)); rd.onerror = onError; rd.readAsText(file); };

export default function Semestres() {
  return (
    <>
      <Titulo sub="El plan de estudios se carga una sola vez. Cada periodo (2026-B, 2027-A…) activa los ciclos que le corresponden, y ahí se abren los cursos, se asignan docentes y se matricula.">Periodos y plan de estudios</Titulo>
      <PlanCard />
      <PeriodosCard />
      <EstructuraCard />
      <OtrosCursosCard />
      <CargaMasivaCard />
    </>
  );
}

/* ---------- 1. Plan de estudios ---------- */
function PlanCard() {
  const { state, dispatch, toast, confirmar } = useApp();
  const plan = state.plan, [res, setRes] = useState(null);
  const leer = (nombre, texto) => setRes({ nombre, r: parsePlan(texto) });
  const aplicar = async () => {
    if (plan && !(await confirmar({ titulo: 'Reemplazar el plan de estudios', txt: 'Los cursos ya abiertos en los periodos se conservan: se enlazan por código con el nuevo plan.', okTxt: 'Reemplazar' }))) return;
    if (dispatch({ type: 'PLAN_SET', plan: res.r.plan, nombre: res.nombre })) { toast(`Se cargaron ${res.r.plan.ciclos.length} ciclos y ${res.r.plan.cursos.length} cursos del plan de estudios.`, 'o', 'Plan de estudios cargado'); setRes(null); }
  };
  const cr = plan ? plan.cursos.reduce((t, c) => t + c.cr, 0) : 0;
  return (
    <Card title="Plan de estudios" right={<>
      <label className="text-xs cursor-pointer"><span className="inline-block px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 font-medium">Cargar archivo .txt</span>
        <input type="file" accept=".txt" className="hidden" onChange={(e) => { leerArchivo(e.target.files[0], leer, () => toast('No se pudo leer el archivo.', 'e', 'Archivo ilegible')); e.target.value = ''; }} /></label>
      <Btn sm onClick={() => leer('plan_estudios.txt', planEjemplo)}>Usar el de ejemplo</Btn>
      <Btn sm onClick={() => descargarTexto('plan_estudios.txt', planEjemplo)}>⬇</Btn>
    </>}>
      {plan ? (
        <>
          <p className="text-sm text-stone-600"><b>{plan.ciclos.length}</b> ciclos · <b>{plan.cursos.length}</b> cursos · <b>{plan.cursos.filter((c) => c.electivo).length}</b> electivos · <b>{cr}</b> créditos <span className="text-xs text-stone-400">· {plan.fuente}</span></p>
          <details className="mt-2"><summary className="text-xs text-stone-500 cursor-pointer">Ver ciclos del plan</summary>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2 mt-2">{plan.ciclos.map((c) => (
              <div key={c.n} className="bg-stone-50 rounded-xl px-3 py-2 text-xs"><b className="text-sm">{etiquetaCiclo(c.n)}</b><div className="text-stone-500">{c.cursos.length} cursos · {c.cursos.reduce((t, x) => t + x.cr, 0)} créditos</div></div>))}</div>
          </details>
        </>
      ) : <Vacio>Aún no se ha cargado el plan de estudios.</Vacio>}
      {res && (res.r.ok ? (
        <Msg nivel="o" className="mt-3"><b>{res.nombre}</b> es válido: {res.r.plan.ciclos.length} ciclos, {res.r.plan.cursos.length} cursos, {res.r.plan.cursos.filter((c) => c.electivo).length} electivos.
          {res.r.avisos.length > 0 && <ul className="list-disc pl-5 text-xs mt-1">{res.r.avisos.map((a, i) => <li key={i}>{a.linea ? `Línea ${a.linea}: ` : ''}{a.msg}</li>)}</ul>}
          <div className="mt-2 flex gap-2"><Btn variant="pri" onClick={aplicar}>Cargar este plan</Btn><Btn onClick={() => setRes(null)}>Descartar</Btn></div></Msg>
      ) : (
        <Msg nivel="e" className="mt-3"><b>No se puede cargar {res.nombre}:</b>
          <ul className="list-disc pl-5 text-xs mt-1">{res.r.errores.map((e, i) => <li key={i}>{e.linea ? `Línea ${e.linea}: ` : ''}{e.msg}{e.texto && <code className="block text-stone-600 truncate">{e.texto}</code>}</li>)}</ul>
          <div className="mt-2"><Btn onClick={() => setRes(null)}>Cerrar</Btn></div></Msg>
      ))}
    </Card>
  );
}

/* ---------- 2. Periodos ---------- */
function PeriodosCard() {
  const { state, dispatch, toast, confirmar } = useApp();
  const [nuevo, setNuevo] = useState(null);
  const anioActual = new Date().getFullYear();
  const id = nuevo ? `${nuevo.anio}-${nuevo.letra}` : '', inf = infoPeriodo(id);
  const guardar = () => {
    if (!validISO(nuevo.inicio) || !validISO(nuevo.fin) || nuevo.inicio >= nuevo.fin) return toast('La fecha de inicio debe ser anterior a la de fin.', 'e', 'Fechas inválidas');
    if (state.dbs[id]) return toast(`Ya existe el periodo ${id}.`, 'e', 'Periodo repetido');
    if (dispatch({ type: 'SEM_NEW', id, nombre: nombrePeriodo(id), inicio: nuevo.inicio, fin: nuevo.fin })) {
      toast(`${nombrePeriodo(id)} se creó con sus ciclos ${inf.ciclos.map((n) => ROMANOS[n - 1]).join(', ')}. Actívelo y abra los cursos.`, 'o', 'Periodo creado'); setNuevo(null);
    }
  };
  const activar = (s) => { if (dispatch({ type: 'SEM_ACTIVATE', id: s.id })) toast(`${s.nombre} es ahora el periodo activo.`, 'o', 'Periodo activado'); };
  const eliminar = async (s) => {
    if (!(await confirmar({ titulo: `¿Eliminar el periodo ${s.id}?`, txt: 'Se perderán sus cursos abiertos, matrículas, actividades y encuestas. El plan de estudios no se toca.', okTxt: 'Eliminar', danger: true }))) return;
    if (dispatch({ type: 'SEM_DELETE', id: s.id })) toast(`El periodo ${s.id} se eliminó.`, 'o', 'Periodo eliminado');
  };
  return (
    <Card title="Periodos académicos" right={<Btn sm variant="pri" onClick={() => setNuevo({ anio: anioActual + 1, letra: 'A', inicio: '', fin: '' })}>➕ Nuevo periodo</Btn>}>
      {nuevo && (
        <div className="bg-stone-50 rounded-xl p-4 mb-3 space-y-3">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Año"><select className={inputCls} value={nuevo.anio} onChange={(e) => setNuevo({ ...nuevo, anio: +e.target.value })}>{[0, 1, 2, 3].map((k) => anioActual - 1 + k).map((a) => <option key={a} value={a}>{a}</option>)}</select></Field>
            <Field label="Tipo de periodo"><Chips valor={nuevo.letra} onChange={(v) => setNuevo({ ...nuevo, letra: v })} opciones={[{ v: 'A', label: 'A', sub: 'ciclos impares' }, { v: 'B', label: 'B', sub: 'ciclos pares' }]} /></Field>
            <Field label="Inicio de clases"><input type="date" className={inputCls} value={nuevo.inicio} onChange={(e) => setNuevo({ ...nuevo, inicio: e.target.value })} /></Field>
            <Field label="Fin del periodo"><input type="date" className={inputCls} value={nuevo.fin} onChange={(e) => setNuevo({ ...nuevo, fin: e.target.value })} /></Field>
          </div>
          <p className="text-sm text-stone-600">Se creará <b>{nombrePeriodo(id)}</b> con los ciclos {inf.ciclos.map((n) => ROMANOS[n - 1]).join(' · ')}.</p>
          <div className="flex gap-2"><Btn variant="pri" onClick={guardar}>Crear periodo</Btn><Btn onClick={() => setNuevo(null)}>Cancelar</Btn></div>
        </div>
      )}
      <Tabla><thead><tr><th>Periodo</th><th>Ciclos</th><th>Fechas</th><th>Origen</th><th></th></tr></thead>
        <tbody>{state.semestres.map((s) => { const p = infoPeriodo(s.id); return (
          <tr key={s.id}><td><b>{s.id}</b> {s.id === state.activo && <Badge kind="impl">Activo</Badge>}<div className="text-xs text-stone-500">{s.nombre}</div></td>
            <td className="text-xs whitespace-nowrap">{p ? p.ciclos.map((n) => ROMANOS[n - 1]).join(' · ') : 'todos'}</td>
            <td className="whitespace-nowrap">{fmtF(s.inicio)} – {fmtF(s.fin)}</td><td className="text-xs text-stone-500">{s.creado}</td>
            <td className="whitespace-nowrap space-x-1">{s.id !== state.activo && <><Btn sm onClick={() => activar(s)}>Activar</Btn><Btn sm variant="danger" onClick={() => eliminar(s)}>Eliminar</Btn></>}</td></tr>); })}</tbody></Tabla>
    </Card>
  );
}

/* ---------- 3. Estructura del periodo: ciclos → cursos → docentes y matrícula ---------- */
function EstructuraCard() {
  const { state, db } = useApp();
  const plan = state.plan, per = infoPeriodo(state.activo);
  const ciclos = plan ? plan.ciclos.filter((c) => !per || per.ciclos.includes(c.n)) : [];
  const [sel, setSel] = useState(null), [panel, setPanel] = useState(null); // panel: { codigo, modo: 'docente' | 'matricula' }
  if (!plan || !ciclos.length) return <Card title={`Estructura del periodo ${state.activo}`}><Vacio>Cargue el plan de estudios para ver los ciclos de este periodo.</Vacio></Card>;
  const abiertos = (c) => c.cursos.filter((x) => ofertaDe(db, x)).length;
  const actual = ciclos.find((c) => c.n === sel) || ciclos.find((c) => abiertos(c) > 0) || ciclos[0];
  const nW = Math.ceil((diff(db.sem.inicio, db.sem.fin) + 1) / 7), semActual = Math.floor(diff(db.sem.inicio, state.hoy) / 7) + 1;
  const conDocente = actual.cursos.filter((x) => { const o = ofertaDe(db, x); return o && o.docentes.length; }).length;
  return (
    <Card title={`Estructura del periodo ${state.activo}`} right={<span className="text-xs text-stone-500">{per ? `Ciclos ${per.etiqueta}` : 'Todos los ciclos'}</span>}>
      <div className="flex flex-wrap items-center gap-1 mb-3" title="Semanas del periodo">
        {Array.from({ length: nW }, (_, i) => <span key={i} className={`h-2 w-6 rounded-full ${i + 1 < semActual ? 'bg-stone-400' : i + 1 === semActual ? 'bg-unsa-guinda' : 'bg-stone-200'}`} />)}
        <span className="text-xs text-stone-500 ml-2">{semActual >= 1 && semActual <= nW ? `Semana ${semActual} de ${nW}` : semActual < 1 ? 'Aún no inicia' : 'Periodo terminado'}</span>
      </div>
      <Chips valor={actual.n} onChange={(n) => { setSel(n); setPanel(null); }} opciones={ciclos.map((c) => ({ v: c.n, label: etiquetaCiclo(c.n), sub: `${abiertos(c)}/${c.cursos.length}` }))} />
      <p className="text-xs text-stone-500 mt-3 mb-1">{abiertos(actual)} de {actual.cursos.length} cursos abiertos · {conDocente} con docente</p>
      <div>{actual.cursos.map((pc) => <FilaCurso key={pc.codigo} pc={pc} panel={panel} setPanel={setPanel} />)}</div>
    </Card>
  );
}

function FilaCurso({ pc, panel, setPanel }) {
  const { state, db, dispatch, toast, confirmar } = useApp();
  const of = ofertaDe(db, pc), matr = of ? db.estudiantes.filter((s) => s.cursos.includes(of.id)).length : 0;
  const acts = of ? db.acts.filter((a) => a.curso === of.id).length : 0;
  const abierto = panel && panel.codigo === pc.codigo;
  const nombresDoc = of ? of.docentes.map((d) => (db.docentes[d] || { nombre: d }).nombre).join(', ') : '';
  const quitar = async () => {
    if (!(await confirmar({ titulo: `¿Quitar ${of.corto} del periodo?`, txt: acts ? `Se eliminarán también sus ${acts} actividades y encuestas.` : 'El curso volverá a quedar pendiente.', okTxt: 'Quitar', danger: true }))) return;
    borrarArchivo(claveArchivo(state.activo, of.id));
    if (dispatch({ type: 'CURSO_DELETE', id: of.id })) { setPanel(null); toast(`${of.corto} se quitó del periodo.`, 'o', 'Curso quitado'); }
  };
  return (
    <div className="py-3 border-b border-stone-100 last:border-0">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-xs bg-stone-100 rounded px-1.5 py-0.5">{pc.codigo}</span>
        <div className="flex-1 min-w-[220px]">
          <span className="font-medium">{pc.nombre}</span> <span className="text-xs text-stone-400">{pc.cr} créd.</span> {pc.electivo && <Badge kind="reem">Electivo</Badge>}
          {of && <div className="text-xs text-stone-500 mt-0.5"><span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: colorCurso(db, of.id) }} />{nombresDoc || 'Sin docente asignado'} · {matr} matriculados</div>}
        </div>
        {!of ? <Badge kind="pend">Pendiente</Badge> : of.docentes.length ? <Badge kind="impl">Abierto</Badge> : <Badge kind="parc">Sin docente</Badge>}
        <div className="flex gap-1.5">
          {!of ? <Btn sm variant="pri" onClick={() => setPanel({ codigo: pc.codigo, modo: 'docente' })}>Abrir curso</Btn> : (
            <>
              <Btn sm onClick={() => setPanel(abierto && panel.modo === 'docente' ? null : { codigo: pc.codigo, modo: 'docente' })}>Docente</Btn>
              <Btn sm onClick={() => setPanel(abierto && panel.modo === 'matricula' ? null : { codigo: pc.codigo, modo: 'matricula' })}>Matrícula</Btn>
              <Btn sm onClick={() => setPanel(abierto && panel.modo === 'silabo' ? null : { codigo: pc.codigo, modo: 'silabo' })}>Sílabo</Btn>
              <Btn sm variant="danger" onClick={quitar}>Quitar</Btn>
            </>
          )}
        </div>
      </div>
      {abierto && (panel.modo === 'docente' ? <PanelDocente pc={pc} of={of} onClose={() => setPanel(null)} /> : panel.modo === 'silabo' ? of && <PanelSilabo curso={of} onClose={() => setPanel(null)} /> : of && <PanelMatricula of={of} onClose={() => setPanel(null)} />)}
    </div>
  );
}

function PanelDocente({ pc, of, onClose }) {
  const { db, dispatch, toast } = useApp();
  const [sel, setSel] = useState(of ? of.docentes : []), [nuevo, setNuevo] = useState({ completo: '', disp: [1, 2, 3, 4, 5] }), [crear, setCrear] = useState(false);
  const alternar = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const registrar = () => {
    if (nuevo.completo.trim().split(/\s+/).length < 2) return toast('Escriba el nombre y al menos un apellido.', 'e', 'Nombre incompleto');
    if (!nuevo.disp.length) return toast('Marque al menos un día de disponibilidad.', 'e', 'Sin disponibilidad');
    if (dispatch({ type: 'DOCENTE_ADD', completo: nuevo.completo, disp: nuevo.disp })) { toast(`${nuevo.completo.trim()} ya puede asignarse a los cursos.`, 'o', 'Docente registrado'); setNuevo({ completo: '', disp: [1, 2, 3, 4, 5] }); setCrear(false); }
  };
  const guardar = () => {
    const ok = of ? dispatch({ type: 'CURSO_DOCENTES', id: of.id, docentes: sel }) : dispatch({ type: 'CURSO_ADD', curso: cursoDesdePlan(pc, sel) });
    if (ok) { toast(of ? `Se actualizó el docente de ${of.corto}.` : `${pc.nombre} quedó abierto en este periodo${sel.length ? '' : ' (aún sin docente)'}.`, 'o', of ? 'Docente asignado' : 'Curso abierto'); onClose(); }
  };
  return (
    <div className="mt-3 bg-stone-50 rounded-xl p-4 space-y-3">
      <div className="text-xs font-medium text-stone-600">Docente(s) del curso</div>
      {Object.keys(db.docentes).length ? <div className="flex flex-wrap gap-1.5">{Object.entries(db.docentes).map(([id, d]) => <Toggle key={id} on={sel.includes(id)} onClick={() => alternar(id)}>{d.completo}</Toggle>)}</div> : <Vacio>Aún no hay docentes en este periodo. Registre uno.</Vacio>}
      {crear ? (
        <div className="bg-white rounded-xl p-3 space-y-2">
          <Field label="Nombre completo"><input className={inputCls} value={nuevo.completo} onChange={(e) => setNuevo({ ...nuevo, completo: e.target.value })} placeholder="Nombres y apellidos" /></Field>
          <div className="text-xs font-medium text-stone-600">Días disponibles</div>
          <div className="flex flex-wrap gap-1.5">{DIAS_SEM.map(([n, t]) => <Toggle key={n} on={nuevo.disp.includes(n)} onClick={() => setNuevo({ ...nuevo, disp: nuevo.disp.includes(n) ? nuevo.disp.filter((x) => x !== n) : [...nuevo.disp, n].sort() })}>{t}</Toggle>)}</div>
          <div className="flex gap-2"><Btn variant="pri" onClick={registrar}>Registrar docente</Btn><Btn onClick={() => setCrear(false)}>Cancelar</Btn></div>
        </div>
      ) : <button type="button" className="text-xs text-unsa-guinda font-medium" onClick={() => setCrear(true)}>+ Registrar un docente nuevo</button>}
      <div className="flex gap-2"><Btn variant="pri" onClick={guardar}>{of ? 'Guardar docente' : 'Abrir curso'}</Btn><Btn onClick={onClose}>Cancelar</Btn></div>
    </div>
  );
}

function PanelMatricula({ of, onClose }) {
  const { db, dispatch, toast } = useApp();
  const [sel, setSel] = useState(() => new Set(db.estudiantes.filter((s) => s.cursos.includes(of.id)).map((s) => s.id)));
  const [q, setQ] = useState(''), [nuevos, setNuevos] = useState('');
  const lista = db.estudiantes.filter((s) => !q.trim() || `${s.id} ${s.nombre}`.toLowerCase().includes(q.trim().toLowerCase()));
  const alternar = (id) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const agregar = () => {
    const nombres = nuevos.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    if (!nombres.length) return toast('Escriba un nombre por línea.', 'e', 'Sin estudiantes');
    if (dispatch({ type: 'ESTUDIANTES_ADD', nombres })) { toast(`Se registraron ${nombres.length} estudiante(s). Márquelos para matricularlos.`, 'o', 'Estudiantes registrados'); setNuevos(''); }
  };
  const guardar = () => { if (dispatch({ type: 'MATRICULA_SET', curso: of.id, estudiantes: [...sel] })) { toast(`${of.corto} tiene ahora ${sel.size} estudiantes matriculados.`, 'o', 'Matrícula guardada'); onClose(); } };
  return (
    <div className="mt-3 bg-stone-50 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input className={inputCls + ' max-w-xs'} placeholder="Buscar estudiante" value={q} onChange={(e) => setQ(e.target.value)} />
        <Btn sm onClick={() => setSel(new Set(db.estudiantes.map((s) => s.id)))}>Marcar todos</Btn><Btn sm onClick={() => setSel(new Set())}>Quitar todos</Btn>
        <span className="text-xs text-stone-500">{sel.size} de {db.estudiantes.length} matriculados</span>
      </div>
      {db.estudiantes.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1 max-h-56 overflow-y-auto">{lista.map((s) => (
          <label key={s.id} className="flex items-center gap-2 text-sm bg-white rounded-lg px-2 py-1.5"><input type="checkbox" checked={sel.has(s.id)} onChange={() => alternar(s.id)} /><span className="text-xs text-stone-400">{s.id}</span>{s.nombre}</label>))}</div>
      ) : <Vacio>Este periodo aún no tiene estudiantes. Agréguelos aquí abajo o impórtelos con la carga masiva.</Vacio>}
      <details><summary className="text-xs text-stone-600 cursor-pointer">Agregar estudiantes nuevos</summary>
        <textarea className={inputCls + ' mt-2 h-24'} placeholder="Un nombre por línea" value={nuevos} onChange={(e) => setNuevos(e.target.value)} />
        <div className="mt-2"><Btn onClick={agregar}>Registrar estudiantes</Btn></div></details>
      <div className="flex gap-2"><Btn variant="pri" onClick={guardar}>Guardar matrícula</Btn><Btn onClick={onClose}>Cancelar</Btn></div>
    </div>
  );
}

/* ---------- 4. Cursos fuera del plan o de otros ciclos (p. ej. cursos de servicio) ---------- */
function OtrosCursosCard() {
  const { state, db, dispatch, toast, confirmar } = useApp();
  const per = infoPeriodo(state.activo), porCodigo = new Map((state.plan?.cursos || []).map((c) => [c.codigo, c]));
  const otros = db.cursos.filter((c) => { const pc = porCodigo.get(c.codigo); return !pc || (per && !per.ciclos.includes(pc.ciclo)); });
  const [cf, setCf] = useState(null);
  const guardar = () => {
    const nombre = cf.nombre.trim(), corto = (cf.corto.trim() || nombre.slice(0, 8)).trim();
    if (!nombre) return toast('Escriba el nombre del curso.', 'e', 'Datos incompletos');
    let id = corto.toUpperCase().replace(/\s+/g, ''), k = 1; const base = id;
    while (db.cursos.some((c) => c.id === id)) id = base + (++k);
    if (dispatch({ type: 'CURSO_ADD', curso: { id, nombre, corto, codigo: '—', cr: +cf.cr || 0, docentes: [], horario: '', externo: true } })) { toast(`${nombre} se registró como curso de otra escuela.`, 'o', 'Curso registrado'); setCf(null); }
  };
  const quitar = async (c) => {
    if (!(await confirmar({ titulo: `¿Quitar ${c.corto}?`, txt: 'Se eliminarán también sus actividades y encuestas.', okTxt: 'Quitar', danger: true }))) return;
    if (dispatch({ type: 'CURSO_DELETE', id: c.id })) toast(`${c.corto} se quitó del periodo.`, 'o', 'Curso quitado');
  };
  return (
    <Card title="Otros cursos del periodo" right={<Btn sm onClick={() => setCf({ nombre: '', corto: '', cr: 0 })}>➕ Curso de otra escuela</Btn>}>
      <p className="text-xs text-stone-500 mb-2">Cursos de servicio (Inglés, Estadística de otra escuela…) y cursos que no pertenecen a los ciclos de este periodo. Sus fechas suman a la carga de los estudiantes.</p>
      {cf && (
        <div className="bg-stone-50 rounded-xl p-3 mb-3 grid md:grid-cols-4 gap-2 items-end">
          <Field label="Nombre" className="md:col-span-2"><input className={inputCls} value={cf.nombre} onChange={(e) => setCf({ ...cf, nombre: e.target.value })} /></Field>
          <Field label="Nombre corto"><input className={inputCls} value={cf.corto} onChange={(e) => setCf({ ...cf, corto: e.target.value })} /></Field>
          <Field label="Créditos"><input type="number" className={inputCls} value={cf.cr} onChange={(e) => setCf({ ...cf, cr: e.target.value })} /></Field>
          <div className="flex gap-2 md:col-span-4"><Btn variant="pri" onClick={guardar}>Guardar</Btn><Btn onClick={() => setCf(null)}>Cancelar</Btn></div>
        </div>
      )}
      {otros.length ? (
        <Tabla><thead><tr><th>Curso</th><th>Código</th><th>Cr.</th><th>Matric.</th><th></th></tr></thead>
          <tbody>{otros.map((c) => { const pc = porCodigo.get(c.codigo); return (
            <tr key={c.id}><td><span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ background: colorCurso(db, c.id) }} />{c.nombre} {c.externo && <Badge kind="reem">otra escuela</Badge>} {pc && <Badge kind="parc">{etiquetaCiclo(pc.ciclo)}</Badge>}</td>
              <td>{c.codigo}</td><td>{c.cr}</td><td>{db.estudiantes.filter((s) => s.cursos.includes(c.id)).length}</td><td><Btn sm variant="danger" onClick={() => quitar(c)}>Quitar</Btn></td></tr>); })}</tbody></Tabla>
      ) : <Vacio>No hay cursos fuera del plan.</Vacio>}
    </Card>
  );
}

/* ---------- 5. Carga masiva del periodo completo (docentes, estudiantes, feriados, actividades) ---------- */
function CargaMasivaCard() {
  const { state, dispatch, toast, confirmar } = useApp();
  const [imp, setImp] = useState(null);
  const leerTxt = (nombre, texto) => setImp({ nombre, texto, r: parseTxt(texto) });
  const importar = async () => {
    const id = imp.r.datos.semestre.id;
    if (state.dbs[id] && !(await confirmar({ titulo: `El periodo ${id} ya existe`, txt: 'Se reemplazarán sus cursos, estudiantes y actividades (se conservan las encuestas).', okTxt: 'Reemplazar', danger: true }))) return;
    if (dispatch({ type: 'SEM_IMPORT', datos: imp.r.datos, nombre: imp.nombre, activar: true })) { toast(`El periodo ${id} se importó y quedó activo.`, 'o', 'Periodo importado'); setImp(null); }
  };
  return (
    <Card title="Carga masiva del periodo desde un archivo .txt">
      <details>
        <summary className="text-xs text-stone-500 cursor-pointer">Docentes, estudiantes, feriados y evaluaciones en un solo archivo (opcional)</summary>
        <p className="text-xs text-stone-500 my-2">Formato TIPO|campo|campo… (ver «Mecanismos y reglas»). Se valida línea por línea antes de importar. Los cursos cuyo código coincide con el plan se enlazan solos.</p>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <input type="file" accept=".txt" className="text-xs" onChange={(e) => leerArchivo(e.target.files[0], leerTxt, () => toast('No se pudo leer el archivo.', 'e', 'Archivo ilegible'))} />
          {Object.keys(MUESTRAS).map((n) => <span key={n} className="text-xs"><Btn sm onClick={() => leerTxt(n, MUESTRAS[n])}>Usar {n}</Btn> <Btn sm onClick={() => descargarTexto(n, MUESTRAS[n])}>⬇</Btn></span>)}
        </div>
        {imp && (imp.r.ok ? (
          <Msg nivel="o"><b>{imp.nombre}</b> es válido: periodo {imp.r.datos.semestre.id}, {imp.r.datos.cursos.length} cursos, {imp.r.datos.estudiantes.length} estudiantes, {imp.r.datos.actividades.length} actividades, {imp.r.datos.feriados.length} feriados.
            {imp.r.avisos.length > 0 && <ul className="list-disc pl-5 text-xs">{imp.r.avisos.map((a, i) => <li key={i}>Línea {a.linea}: {a.msg}</li>)}</ul>}
            <div className="mt-2"><Btn variant="pri" onClick={importar}>Importar y activar</Btn></div></Msg>
        ) : (
          <Msg nivel="e"><b>No se puede importar {imp.nombre}:</b><ul className="list-disc pl-5 text-xs">{imp.r.errores.map((e, i) => <li key={i}>Línea {e.linea}: {e.msg}{e.texto && <code className="block text-stone-600 truncate">{e.texto}</code>}</li>)}</ul></Msg>
        ))}
      </details>
    </Card>
  );
}
