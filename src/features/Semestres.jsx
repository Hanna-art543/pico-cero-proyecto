import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { parseTxt, validISO, fmtF } from '../core/index.js';
import sem2026B from '../data/semestre_2026B.txt?raw';
import sem2027A from '../data/semestre_2027A_prueba.txt?raw';
import caso from '../data/demo_caso_documento.txt?raw';
import feriadoTxt from '../data/demo_feriado_y_separacion.txt?raw';
import { colorCurso } from '../state/selectors.js';
import { Titulo, Card, Btn, Msg, Tabla, Field, inputCls, Badge, descargarTexto } from '../components/ui.jsx';

const MUESTRAS = { 'semestre_2026B.txt': sem2026B, 'semestre_2027A_prueba.txt': sem2027A, 'demo_caso_documento.txt': caso, 'demo_feriado_y_separacion.txt': feriadoTxt };

export default function Semestres() {
  const { state, dispatch, db, toast, confirmar } = useApp();
  const [nuevo, setNuevo] = useState(null), [imp, setImp] = useState(null), [cf, setCf] = useState(null);
  const guardarSem = () => {
    if (!nuevo.id.trim() || !nuevo.nombre.trim()) return toast('Complete el id y el nombre del semestre.', 'e', 'Datos incompletos');
    if (!validISO(nuevo.inicio) || !validISO(nuevo.fin) || nuevo.inicio >= nuevo.fin) return toast('La fecha de inicio debe ser anterior a la de fin.', 'e', 'Fechas inválidas');
    if (state.dbs[nuevo.id]) return toast('Ya existe un semestre con ese id.', 'e', 'Id repetido');
    if (dispatch({ type: 'SEM_NEW', ...nuevo })) { toast(`El semestre ${nuevo.id} se creó. Puede activarlo cuando quiera.`, 'o', 'Semestre creado'); setNuevo(null); }
  };
  const leerTxt = (nombre, texto) => setImp({ nombre, texto, r: parseTxt(texto) });
  const leerArchivo = (file) => { if (!file) return; const rd = new FileReader(); rd.onload = () => leerTxt(file.name, String(rd.result)); rd.onerror = () => toast('No se pudo leer el archivo.', 'e', 'Archivo ilegible'); rd.readAsText(file); };
  const importar = async () => {
    const id = imp.r.datos.semestre.id;
    if (state.dbs[id] && !(await confirmar({ titulo: `El semestre ${id} ya existe`, txt: 'Se reemplazarán sus cursos, estudiantes y actividades (se conservan las encuestas).', okTxt: 'Reemplazar', danger: true }))) return;
    if (dispatch({ type: 'SEM_IMPORT', datos: imp.r.datos, nombre: imp.nombre, activar: true })) { toast(`El semestre ${id} se importó y quedó activo.`, 'o', 'Semestre importado'); setImp(null); }
  };
  const addCurso = () => {
    if (!cf.id.trim() || !cf.nombre.trim()) return toast('Complete el id y el nombre del curso.', 'e', 'Datos incompletos');
    if (db.cursos.some((c) => c.id === cf.id.trim())) return toast('Ya existe un curso con ese id.', 'e', 'Id repetido');
    if (dispatch({ type: 'CURSO_ADD', curso: { id: cf.id.trim(), nombre: cf.nombre.trim(), corto: cf.corto.trim() || cf.id.trim(), codigo: cf.codigo || '—', cr: +cf.cr || 0, docentes: cf.docente ? [cf.docente] : [], horario: '', externo: cf.externo } })) { toast(`${cf.nombre.trim()} se registró en el semestre ${state.activo}.`, 'o', 'Curso registrado'); setCf(null); }
  };
  const activar = (s) => { if (dispatch({ type: 'SEM_ACTIVATE', id: s.id })) toast(`${s.nombre} es ahora el semestre activo.`, 'o', 'Semestre activado'); };
  const eliminarSem = async (s) => {
    if (!(await confirmar({ titulo: `¿Eliminar el semestre ${s.id}?`, txt: 'Se perderán sus cursos, actividades y encuestas.', okTxt: 'Eliminar', danger: true }))) return;
    if (dispatch({ type: 'SEM_DELETE', id: s.id })) toast(`El semestre ${s.id} se eliminó.`, 'o', 'Semestre eliminado');
  };
  const eliminarCurso = async (c) => {
    if (!(await confirmar({ titulo: `¿Eliminar ${c.corto}?`, txt: 'Se eliminarán también sus actividades y encuestas.', okTxt: 'Eliminar', danger: true }))) return;
    if (dispatch({ type: 'CURSO_DELETE', id: c.id })) toast(`${c.corto} se eliminó del semestre.`, 'o', 'Curso eliminado');
  };
  return (
    <>
      <Titulo sub="La información que registra Coordinación queda disponible para docentes, estudiantes y delegados según sus permisos.">Semestres y cursos</Titulo>
      <Card title="Semestres académicos" right={<Btn sm variant="pri" onClick={() => setNuevo({ id: '', nombre: '', inicio: '', fin: '' })}>➕ Nuevo semestre</Btn>}>
        {nuevo && (
          <div className="bg-stone-50 rounded-xl p-3 mb-3 grid md:grid-cols-5 gap-2 items-end">
            <Field label="Id"><input className={inputCls} value={nuevo.id} onChange={(e) => setNuevo({ ...nuevo, id: e.target.value })} placeholder="2027-A" /></Field>
            <Field label="Nombre"><input className={inputCls} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} /></Field>
            <Field label="Inicio"><input type="date" className={inputCls} value={nuevo.inicio} onChange={(e) => setNuevo({ ...nuevo, inicio: e.target.value })} /></Field>
            <Field label="Fin"><input type="date" className={inputCls} value={nuevo.fin} onChange={(e) => setNuevo({ ...nuevo, fin: e.target.value })} /></Field>
            <div className="flex gap-2"><Btn variant="pri" onClick={guardarSem}>Guardar</Btn><Btn onClick={() => setNuevo(null)}>Cancelar</Btn></div>
          </div>
        )}
        <Tabla><thead><tr><th>Id</th><th>Nombre</th><th>Periodo</th><th>Origen</th><th></th></tr></thead>
          <tbody>{state.semestres.map((s) => (
            <tr key={s.id}><td><b>{s.id}</b> {s.id === state.activo && <Badge kind="impl">Activo</Badge>}</td><td>{s.nombre}</td><td className="whitespace-nowrap">{fmtF(s.inicio)} – {fmtF(s.fin)}</td><td className="text-xs text-stone-500">{s.creado}</td>
              <td className="whitespace-nowrap space-x-1">{s.id !== state.activo && <><Btn sm onClick={() => activar(s)}>Activar</Btn><Btn sm variant="danger" onClick={() => eliminarSem(s)}>Eliminar</Btn></>}</td></tr>))}</tbody></Tabla>
      </Card>
      <Card title="Carga masiva: semestre completo desde un archivo .txt">
        <p className="text-xs text-stone-500 mb-2">Formato TIPO|campo|campo… (ver «Mecanismos y reglas»). Se valida línea por línea antes de importar.</p>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <input type="file" accept=".txt" className="text-xs" onChange={(e) => leerArchivo(e.target.files[0])} />
          {Object.keys(MUESTRAS).map((n) => <span key={n} className="text-xs"><Btn sm onClick={() => leerTxt(n, MUESTRAS[n])}>Usar {n}</Btn> <Btn sm onClick={() => descargarTexto(n, MUESTRAS[n])}>⬇</Btn></span>)}
        </div>
        {imp && (imp.r.ok ? (
          <Msg nivel="o"><b>{imp.nombre}</b> es válido: semestre {imp.r.datos.semestre.id}, {imp.r.datos.cursos.length} cursos, {imp.r.datos.estudiantes.length} estudiantes, {imp.r.datos.actividades.length} actividades, {imp.r.datos.feriados.length} feriados.
            {imp.r.avisos.length > 0 && <ul className="list-disc pl-5 text-xs">{imp.r.avisos.map((a, i) => <li key={i}>Línea {a.linea}: {a.msg}</li>)}</ul>}
            <div className="mt-2"><Btn variant="pri" onClick={importar}>Importar y activar</Btn></div></Msg>
        ) : (
          <Msg nivel="e"><b>No se puede importar {imp.nombre}:</b><ul className="list-disc pl-5 text-xs">{imp.r.errores.map((e, i) => <li key={i}>Línea {e.linea}: {e.msg}{e.texto && <code className="block text-stone-600 truncate">{e.texto}</code>}</li>)}</ul></Msg>
        ))}
      </Card>
      <Card title={`Cursos del semestre ${state.activo}`} right={<Btn sm variant="pri" onClick={() => setCf({ id: '', nombre: '', corto: '', codigo: '', cr: 3, docente: '', externo: false })}>➕ Registrar curso</Btn>}>
        {cf && (
          <div className="bg-stone-50 rounded-xl p-3 mb-3 grid md:grid-cols-4 gap-2 items-end">
            <Field label="Id"><input className={inputCls} value={cf.id} onChange={(e) => setCf({ ...cf, id: e.target.value })} /></Field>
            <Field label="Nombre"><input className={inputCls} value={cf.nombre} onChange={(e) => setCf({ ...cf, nombre: e.target.value })} /></Field>
            <Field label="Nombre corto"><input className={inputCls} value={cf.corto} onChange={(e) => setCf({ ...cf, corto: e.target.value })} /></Field>
            <Field label="Código"><input className={inputCls} value={cf.codigo} onChange={(e) => setCf({ ...cf, codigo: e.target.value })} /></Field>
            <Field label="Créditos"><input type="number" className={inputCls} value={cf.cr} onChange={(e) => setCf({ ...cf, cr: e.target.value })} /></Field>
            <Field label="Docente"><select className={inputCls} value={cf.docente} onChange={(e) => setCf({ ...cf, docente: e.target.value })}><option value="">—</option>{Object.entries(db.docentes).map(([id, d]) => <option key={id} value={id}>{d.completo}</option>)}</select></Field>
            <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={cf.externo} onChange={(e) => setCf({ ...cf, externo: e.target.checked })} /> Curso de otra escuela</label>
            <div className="flex gap-2"><Btn variant="pri" onClick={addCurso}>Guardar</Btn><Btn onClick={() => setCf(null)}>Cancelar</Btn></div>
          </div>
        )}
        <Tabla><thead><tr><th>Curso</th><th>Código</th><th>Cr.</th><th>Docente(s)</th><th>Matric.</th><th></th></tr></thead>
          <tbody>{db.cursos.map((c) => <tr key={c.id}><td><span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ background: colorCurso(db, c.id) }} />{c.nombre} {c.externo && <Badge kind="reem">otra escuela</Badge>}</td><td>{c.codigo}</td><td>{c.cr}</td>
            <td className="text-xs">{c.docentes.map((d) => (db.docentes[d] || { nombre: d }).nombre).join(', ') || '—'}</td><td>{db.estudiantes.filter((s) => s.cursos.includes(c.id)).length}</td>
            <td><Btn sm variant="danger" onClick={() => eliminarCurso(c)}>Eliminar</Btn></td></tr>)}</tbody></Tabla>
      </Card>
    </>
  );
}
