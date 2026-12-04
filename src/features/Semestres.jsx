import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { parseTxt, validISO, fmtF } from '../core/index.js';
import sem2026B from '../data/semestre_2026B.txt?raw';
import sem2027A from '../data/semestre_2027A_prueba.txt?raw';
import caso from '../data/demo_caso_documento.txt?raw';
import feriadoTxt from '../data/demo_feriado_y_separacion.txt?raw';
import { Titulo, Card, Btn, Msg, Tabla, Field, inputCls, Badge, descargarTexto } from '../components/ui.jsx';

const MUESTRAS = { 'semestre_2026B.txt': sem2026B, 'semestre_2027A_prueba.txt': sem2027A, 'demo_caso_documento.txt': caso, 'demo_feriado_y_separacion.txt': feriadoTxt };

export default function Semestres() {
  const { state, dispatch, db, toast } = useApp();
  const [nuevo, setNuevo] = useState(null), [imp, setImp] = useState(null), [cf, setCf] = useState(null);
  const guardarSem = () => {
    if (!nuevo.id.trim() || !nuevo.nombre.trim()) return toast('Complete id y nombre', 'e');
    if (!validISO(nuevo.inicio) || !validISO(nuevo.fin) || nuevo.inicio >= nuevo.fin) return toast('Fechas inválidas (inicio < fin)', 'e');
    if (state.dbs[nuevo.id]) return toast('Ya existe un semestre con ese id', 'e');
    if (dispatch({ type: 'SEM_NEW', ...nuevo })) setNuevo(null);
  };
  const leerTxt = (nombre, texto) => setImp({ nombre, texto, r: parseTxt(texto) });
  const leerArchivo = (file) => { if (!file) return; const rd = new FileReader(); rd.onload = () => leerTxt(file.name, String(rd.result)); rd.onerror = () => toast('No se pudo leer el archivo', 'e'); rd.readAsText(file); };
  const importar = () => {
    const id = imp.r.datos.semestre.id;
    if (state.dbs[id] && !window.confirm(`El semestre ${id} ya existe. Se reemplazarán sus cursos, estudiantes y actividades (se conservan las encuestas). ¿Continuar?`)) return;
    if (dispatch({ type: 'SEM_IMPORT', datos: imp.r.datos, nombre: imp.nombre, activar: true })) { toast(`✔ Semestre ${id} importado y activado`); setImp(null); }
  };
  const addCurso = () => {
    if (!cf.id.trim() || !cf.nombre.trim()) return toast('Complete id y nombre', 'e');
    if (dispatch({ type: 'CURSO_ADD', curso: { id: cf.id.trim(), nombre: cf.nombre.trim(), corto: cf.corto.trim() || cf.id.trim(), codigo: cf.codigo || '—', cr: +cf.cr || 0, docentes: cf.docente ? [cf.docente] : [], horario: '', externo: cf.externo } })) setCf(null);
  };
  return (
    <>
      <Titulo sub="La información que registra Coordinación queda disponible para docentes, estudiantes y delegados según sus permisos.">Semestres y cursos</Titulo>
      <Card title="Semestres académicos" right={<Btn sm variant="pri" onClick={() => setNuevo({ id: '', nombre: '', inicio: '', fin: '' })}>➕ Nuevo semestre</Btn>}>
        {nuevo && (
          <div className="bg-slate-50 border rounded-lg p-3 mb-3 grid md:grid-cols-5 gap-2 items-end">
            <Field label="Id"><input className={inputCls} value={nuevo.id} onChange={(e) => setNuevo({ ...nuevo, id: e.target.value })} placeholder="2027-A" /></Field>
            <Field label="Nombre"><input className={inputCls} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} /></Field>
            <Field label="Inicio"><input type="date" className={inputCls} value={nuevo.inicio} onChange={(e) => setNuevo({ ...nuevo, inicio: e.target.value })} /></Field>
            <Field label="Fin"><input type="date" className={inputCls} value={nuevo.fin} onChange={(e) => setNuevo({ ...nuevo, fin: e.target.value })} /></Field>
            <div className="flex gap-2"><Btn variant="ok" onClick={guardarSem}>Guardar</Btn><Btn onClick={() => setNuevo(null)}>Cancelar</Btn></div>
          </div>
        )}
        <Tabla><thead><tr><th>Id</th><th>Nombre</th><th>Periodo</th><th>Origen</th><th></th></tr></thead>
          <tbody>{state.semestres.map((s) => (
            <tr key={s.id}><td><b>{s.id}</b> {s.id === state.activo && <Badge kind="impl">Activo</Badge>}</td><td>{s.nombre}</td><td className="whitespace-nowrap">{fmtF(s.inicio)} – {fmtF(s.fin)}</td><td className="text-xs text-slate-500">{s.creado}</td>
              <td className="whitespace-nowrap space-x-1">{s.id !== state.activo && <><Btn sm onClick={() => dispatch({ type: 'SEM_ACTIVATE', id: s.id })}>Activar</Btn><Btn sm variant="danger" onClick={() => window.confirm(`¿Eliminar el semestre ${s.id}?`) && dispatch({ type: 'SEM_DELETE', id: s.id })}>Eliminar</Btn></>}</td></tr>))}</tbody></Tabla>
      </Card>
      <Card title="Carga masiva: semestre completo desde un archivo .txt">
        <p className="text-xs text-slate-500 mb-2">Formato TIPO|campo|campo… (ver «Mecanismos y reglas»). Se valida línea por línea antes de importar.</p>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <input type="file" accept=".txt" className="text-xs" onChange={(e) => leerArchivo(e.target.files[0])} />
          {Object.keys(MUESTRAS).map((n) => <span key={n} className="text-xs"><Btn sm onClick={() => leerTxt(n, MUESTRAS[n])}>Usar {n}</Btn> <Btn sm onClick={() => descargarTexto(n, MUESTRAS[n])}>⬇</Btn></span>)}
        </div>
        {imp && (imp.r.ok ? (
          <Msg nivel="o">✔ <b>{imp.nombre}</b> es válido: semestre {imp.r.datos.semestre.id}, {imp.r.datos.cursos.length} cursos, {imp.r.datos.estudiantes.length} estudiantes, {imp.r.datos.actividades.length} actividades, {imp.r.datos.feriados.length} feriados.
            {imp.r.avisos.length > 0 && <ul className="list-disc pl-5 text-xs">{imp.r.avisos.map((a, i) => <li key={i}>Línea {a.linea}: {a.msg}</li>)}</ul>}
            <div className="mt-2"><Btn variant="ok" onClick={importar}>Importar y activar</Btn></div></Msg>
        ) : (
          <Msg nivel="e"><b>No se puede importar {imp.nombre}:</b><ul className="list-disc pl-5 text-xs">{imp.r.errores.map((e, i) => <li key={i}>Línea {e.linea}: {e.msg}{e.texto && <code className="block text-slate-600 truncate">{e.texto}</code>}</li>)}</ul></Msg>
        ))}
      </Card>
      <Card title={`Cursos del semestre ${state.activo}`} right={<Btn sm variant="pri" onClick={() => setCf({ id: '', nombre: '', corto: '', codigo: '', cr: 3, docente: '', externo: false })}>➕ Registrar curso</Btn>}>
        {cf && (
          <div className="bg-slate-50 border rounded-lg p-3 mb-3 grid md:grid-cols-4 gap-2 items-end">
            <Field label="Id"><input className={inputCls} value={cf.id} onChange={(e) => setCf({ ...cf, id: e.target.value })} /></Field>
            <Field label="Nombre"><input className={inputCls} value={cf.nombre} onChange={(e) => setCf({ ...cf, nombre: e.target.value })} /></Field>
            <Field label="Nombre corto"><input className={inputCls} value={cf.corto} onChange={(e) => setCf({ ...cf, corto: e.target.value })} /></Field>
            <Field label="Código"><input className={inputCls} value={cf.codigo} onChange={(e) => setCf({ ...cf, codigo: e.target.value })} /></Field>
            <Field label="Créditos"><input type="number" className={inputCls} value={cf.cr} onChange={(e) => setCf({ ...cf, cr: e.target.value })} /></Field>
            <Field label="Docente"><select className={inputCls} value={cf.docente} onChange={(e) => setCf({ ...cf, docente: e.target.value })}><option value="">—</option>{Object.entries(db.docentes).map(([id, d]) => <option key={id} value={id}>{d.completo}</option>)}</select></Field>
            <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={cf.externo} onChange={(e) => setCf({ ...cf, externo: e.target.checked })} /> Curso de otra escuela</label>
            <div className="flex gap-2"><Btn variant="ok" onClick={addCurso}>Guardar</Btn><Btn onClick={() => setCf(null)}>Cancelar</Btn></div>
          </div>
        )}
        <Tabla><thead><tr><th>Curso</th><th>Código</th><th>Cr.</th><th>Docente(s)</th><th>Matric.</th><th></th></tr></thead>
          <tbody>{db.cursos.map((c) => <tr key={c.id}><td><span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ background: c.color }} />{c.nombre} {c.externo && <Badge kind="reem">otra escuela</Badge>}</td><td>{c.codigo}</td><td>{c.cr}</td>
            <td className="text-xs">{c.docentes.map((d) => (db.docentes[d] || { nombre: d }).nombre).join(', ') || '—'}</td><td>{db.estudiantes.filter((s) => s.cursos.includes(c.id)).length}</td>
            <td><Btn sm variant="danger" onClick={() => window.confirm(`¿Eliminar ${c.corto} con sus actividades y encuestas?`) && dispatch({ type: 'CURSO_DELETE', id: c.id })}>Eliminar</Btn></td></tr>)}</tbody></Tabla>
      </Card>
    </>
  );
}
