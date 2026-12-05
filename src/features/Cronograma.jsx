import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { parsearCSV, validarFilas, CSV_EJEMPLO, fmtF, validISO, TIPOS } from '../core/index.js';
import { cursoDe } from '../state/selectors.js';
import { Titulo, Card, Btn, Msg, Tabla, Field, inputCls, Peso, descargarTexto, Badge } from '../components/ui.jsx';
import Calendario from '../components/Calendario.jsx';

export default function Cronograma() {
  const { state, dispatch, db, rol, toast, confirmar } = useApp();
  const co = rol === 'coord', [txt, setTxt] = useState(''), [res, setRes] = useState(null), [fer, setFer] = useState({ fecha: '', nombre: '', tipo: 'Institucional' });
  const validar = () => {
    const r = parsearCSV(txt); if (r.err) return setRes({ err: r.err });
    setRes({ out: validarFilas(db, r.filas) });
  };
  const leer = (file) => { if (!file) return; const rd = new FileReader(); rd.onload = () => { setTxt(String(rd.result)); setRes(null); }; rd.onerror = () => setRes({ err: 'No se pudo leer el archivo.' }); rd.readAsText(file); };
  const importar = () => {
    const ok = res.out.filter((x) => x.act).map((x) => x.act);
    if (dispatch({ type: 'ACTS_IMPORT', acts: ok })) { toast(`Se importaron ${ok.length} actividades y los cronogramas individuales se actualizaron.`, 'o', 'Importación completa'); setRes(null); setTxt(''); }
  };
  const addFer = () => {
    if (!validISO(fer.fecha) || !fer.nombre.trim()) return toast('Indique una fecha válida y un nombre para el feriado.', 'e', 'Datos incompletos');
    if (db.holidays.some((h) => h.fecha === fer.fecha)) return toast(`El ${fmtF(fer.fecha)} ya está registrado como feriado.`, 'w', 'Feriado repetido');
    if (dispatch({ type: 'FERIADO_ADD', fecha: fer.fecha, nombre: fer.nombre.trim(), tipo: fer.tipo })) { toast(`${fer.nombre.trim()} (${fmtF(fer.fecha)}) quedó marcado como día no disponible.`, 'o', 'Feriado agregado'); setFer({ fecha: '', nombre: '', tipo: 'Institucional' }); }
  };
  const quitarFer = async (f) => {
    if (!(await confirmar({ titulo: '¿Quitar este feriado?', txt: `${f.nombre} (${fmtF(f.fecha)}) volverá a ser un día disponible.`, okTxt: 'Quitar', danger: true }))) return;
    if (dispatch({ type: 'FERIADO_DEL', fecha: f.fecha })) toast(`${fmtF(f.fecha)} volvió a ser un día disponible.`, 'o', 'Feriado quitado');
  };
  const cursos = db.cursos.map((c) => c.id);
  const nOk = res?.out?.filter((x) => x.act).length || 0;
  return (
    <>
      <Titulo sub={`Fechas establecidas de exámenes y evaluaciones, más las actividades registradas por los docentes. ${co ? 'Usted carga el cronograma y los feriados.' : 'Solo lectura.'}`}>Cronograma general</Titulo>
      {co && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card title="Cargar evaluaciones (CSV/JSON)">
            <div className="flex flex-wrap gap-2 mb-2">
              <input type="file" accept=".csv,.json,.txt" onChange={(e) => leer(e.target.files[0])} className="text-xs" />
              <Btn sm onClick={() => { setTxt(CSV_EJEMPLO); setRes(null); }}>Usar ejemplo con errores</Btn>
              <Btn sm onClick={() => descargarTexto('plantilla_evaluaciones.csv', CSV_EJEMPLO.split('\n')[0] + '\nIHC,Práctica de usabilidad,practica,2026-10-14,3\n')}>⬇ Plantilla CSV</Btn>
            </div>
            <textarea className={inputCls + ' font-mono text-xs h-28'} value={txt} onChange={(e) => { setTxt(e.target.value); setRes(null); }} placeholder="curso,actividad,tipo,fecha,peso" />
            <div className="mt-2"><Btn variant="pri" disabled={!txt.trim()} onClick={validar}>Validar</Btn></div>
            {res?.err && <Msg nivel="e">{res.err}</Msg>}
            {res?.out && (
              <>
                <Tabla><thead><tr><th>Fila</th><th>Resultado</th></tr></thead>
                  <tbody>{res.out.map((x) => <tr key={x.fila}><td>{x.fila}</td><td>{x.e.length ? <span className="text-red-700">{x.e.join('; ')}</span> : <span className="text-emerald-700">Válida{x.pesoDef ? ' (peso por defecto)' : ''}</span>}</td></tr>)}</tbody></Tabla>
                <div className="mt-2"><Btn variant="pri" disabled={!nOk} onClick={importar}>Importar {nOk} fila(s) válida(s)</Btn></div>
              </>
            )}
          </Card>
          <Card title="Feriados y días no disponibles">
            <Tabla><thead><tr><th>Fecha</th><th>Nombre</th><th>Tipo</th><th></th></tr></thead>
              <tbody>{db.holidays.map((f) => <tr key={f.fecha}><td className="whitespace-nowrap">{fmtF(f.fecha)}</td><td>{f.nombre}</td><td>{f.tipo}</td><td><Btn sm onClick={() => quitarFer(f)}>Quitar</Btn></td></tr>)}</tbody></Tabla>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <input type="date" className={inputCls} value={fer.fecha} onChange={(e) => setFer({ ...fer, fecha: e.target.value })} />
              <input className={inputCls} placeholder="Nombre" value={fer.nombre} onChange={(e) => setFer({ ...fer, nombre: e.target.value })} />
              <select className={inputCls} value={fer.tipo} onChange={(e) => setFer({ ...fer, tipo: e.target.value })}><option>Nacional</option><option>Institucional</option></select>
            </div>
            <div className="mt-2"><Btn variant="pri" onClick={addFer}>Agregar feriado</Btn></div>
            <p className="text-xs text-stone-500 mt-2">Los feriados institucionales deben confirmarse con el calendario oficial de la UNSA.</p>
          </Card>
        </div>
      )}
      <Card title="Calendario"><Calendario db={db} cursos={cursos} prm={state.prm} hoy={state.hoy} /></Card>
    </>
  );
}
