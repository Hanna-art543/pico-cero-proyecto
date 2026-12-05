import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { fmtF, validISO } from '../core/index.js';
import { Titulo, Card, Btn, Tabla, inputCls } from '../components/ui.jsx';

export default function Feriados() {
  const { dispatch, db, toast, confirmar } = useApp();
  const [fer, setFer] = useState({ fecha: '', nombre: '', tipo: 'Institucional' });
  const addFer = () => {
    if (!validISO(fer.fecha) || !fer.nombre.trim()) return toast('Indique una fecha válida y un nombre para el feriado.', 'e', 'Datos incompletos');
    if (db.holidays.some((h) => h.fecha === fer.fecha)) return toast(`El ${fmtF(fer.fecha)} ya está registrado como feriado.`, 'w', 'Feriado repetido');
    if (dispatch({ type: 'FERIADO_ADD', fecha: fer.fecha, nombre: fer.nombre.trim(), tipo: fer.tipo })) { toast(`${fer.nombre.trim()} (${fmtF(fer.fecha)}) quedó marcado como día no disponible.`, 'o', 'Feriado agregado'); setFer({ fecha: '', nombre: '', tipo: 'Institucional' }); }
  };
  const quitarFer = async (f) => {
    if (!(await confirmar({ titulo: '¿Quitar este feriado?', txt: `${f.nombre} (${fmtF(f.fecha)}) volverá a ser un día disponible.`, okTxt: 'Quitar', danger: true }))) return;
    if (dispatch({ type: 'FERIADO_DEL', fecha: f.fecha })) toast(`${fmtF(f.fecha)} volvió a ser un día disponible.`, 'o', 'Feriado quitado');
  };
  return (
    <>
      <Titulo sub="Días no disponibles para evaluaciones. El algoritmo y las validaciones los excluyen automáticamente.">Feriados</Titulo>
      <Card title={`Feriados del periodo (${db.holidays.length})`}>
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
    </>
  );
}
