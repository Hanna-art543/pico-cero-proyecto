import { useRef, useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { Btn, Badge, Tabla, descargarTexto } from './ui.jsx';
import { fmt, TIPOS, parseSilabo, validarSilabo, plantillaSilabo } from '../core/index.js';
import { MAX_BYTES, claveArchivo, guardarArchivo, obtenerArchivo, borrarArchivo } from '../state/archivos.js';

const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

async function abrirArchivo(k, nombre, descargar) {
  const blob = await obtenerArchivo(k);
  if (!blob) throw new Error('El archivo no está en este navegador (se adjuntó desde otro equipo o se borraron los datos del sitio).');
  const url = URL.createObjectURL(blob);
  if (descargar) { const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); }
  else window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Solo lectura: para estudiantes y delegados. */
export function SilaboLink({ curso }) {
  const { state, toast } = useApp();
  const s = curso.silabo;
  if (!s?.nombre) return <span className="text-xs text-stone-400">Sílabo no publicado</span>;
  const k = claveArchivo(state.activo, curso.id);
  const act = (d) => abrirArchivo(k, s.nombre, d).catch((e) => toast(e.message, 'e', 'No se pudo abrir el sílabo'));
  return <span className="text-xs">Sílabo: <b>{s.nombre}</b> <button className="text-unsa-guinda font-medium ml-1" onClick={() => act(false)}>Ver</button> · <button className="text-unsa-guinda font-medium" onClick={() => act(true)}>Descargar</button></span>;
}

/** Panel de gestión (coordinación y docente del curso). */
export default function PanelSilabo({ curso, onClose }) {
  const { state, db, dispatch, toast, modal, confirmar } = useApp();
  const fDoc = useRef(null), fTxt = useRef(null);
  const [prev, setPrev] = useState(null);
  const s = curso.silabo, k = claveArchivo(state.activo, curso.id);

  const adjuntar = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > MAX_BYTES) return modal({ nivel: 'w', titulo: 'Archivo demasiado grande', txt: `El sílabo pesa ${kb(f.size)} y el máximo es ${kb(MAX_BYTES)}. Comprímalo o suba una versión más liviana.` });
    try { await guardarArchivo(k, f); } catch (er) { return toast(er.message || 'No se pudo guardar el archivo.', 'e', 'No se guardó el sílabo'); }
    if (dispatch({ type: 'SILABO_META', curso: curso.id, meta: { nombre: f.name, tam: f.size, mime: f.type, cargado: state.hoy }, quien: 'Se' })) toast(`«${f.name}» quedó adjunto a ${curso.corto}.`, 'o', 'Sílabo adjuntado');
  };
  const quitar = async () => {
    if (!(await confirmar({ titulo: '¿Quitar el sílabo?', txt: `Se quitará «${s.nombre}» de ${curso.corto}. Las evaluaciones ya importadas se conservan.`, okTxt: 'Quitar', danger: true }))) return;
    await borrarArchivo(k);
    dispatch({ type: 'SILABO_META', curso: curso.id, meta: null });
    toast('El documento se quitó del curso.', 'o', 'Sílabo quitado');
  };
  const ver = (d) => abrirArchivo(k, s.nombre, d).catch((er) => toast(er.message, 'e', 'No se pudo abrir el sílabo'));

  const leerTxt = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const p = parseSilabo(await f.text());
    const r = validarSilabo(db, p, curso.id);
    setPrev({ nombre: f.name, ...r });
  };
  const importar = () => {
    if (dispatch({ type: 'SILABO_ACTS', curso: curso.id, acts: prev.validas, fuente: prev.nombre })) {
      const n = prev.validas.length, om = prev.filas.length - n;
      setPrev(null);
      modal({ nivel: 'o', titulo: 'Evaluaciones importadas', txt: `Se agregaron ${n} evaluaciones de ${curso.corto} al cronograma.${om ? ` Se omitieron ${om} con errores.` : ''}` });
    }
  };

  return (
    <div className="mt-3 bg-stone-50 rounded-xl p-4 space-y-4">
      <div>
        <div className="text-xs font-medium text-stone-600 mb-2">Documento del sílabo</div>
        {s?.nombre ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">{s.nombre}</span><span className="text-xs text-stone-400">{kb(s.tam)} · {fmt(s.cargado)}</span>
            <Btn sm onClick={() => ver(false)}>Ver</Btn><Btn sm onClick={() => ver(true)}>Descargar</Btn>
            <Btn sm onClick={() => fDoc.current.click()}>Reemplazar</Btn><Btn sm variant="danger" onClick={quitar}>Quitar</Btn>
          </div>
        ) : <div className="flex items-center gap-2"><Btn sm variant="pri" onClick={() => fDoc.current.click()}>Adjuntar documento</Btn><span className="text-xs text-stone-400">PDF, DOCX, DOC o TXT · máx. {kb(MAX_BYTES)} · se guarda en este navegador</span></div>}
        <input ref={fDoc} type="file" accept=".pdf,.docx,.doc,.txt" className="hidden" onChange={adjuntar} />
      </div>
      <div>
        <div className="text-xs font-medium text-stone-600 mb-2">Evaluaciones del sílabo (.txt){s?.evaluaciones ? ` · ${s.evaluaciones} importadas` : ''}</div>
        <div className="flex flex-wrap gap-2">
          <Btn sm variant="pri" onClick={() => fTxt.current.click()}>Cargar .txt de evaluaciones</Btn>
          <Btn sm onClick={() => descargarTexto(`silabo_${curso.corto}.txt`, plantillaSilabo(curso))}>Descargar plantilla</Btn>
        </div>
        <input ref={fTxt} type="file" accept=".txt,text/plain" className="hidden" onChange={leerTxt} />
        {prev && (
          <div className="mt-3 bg-white rounded-xl p-3 space-y-2">
            <div className="text-xs text-stone-500">{prev.nombre}</div>
            {prev.errores.map((x, i) => <div key={i} className="text-xs text-red-700">{x.linea ? `Línea ${x.linea}: ` : ''}{x.msg}</div>)}
            {prev.filas.length > 0 && (
              <Tabla><thead><tr><th>Línea</th><th>Evaluación</th><th>Tipo</th><th>Fecha</th><th>Peso</th><th>Resultado</th></tr></thead>
                <tbody>{prev.filas.map((f) => (
                  <tr key={f.linea}><td>{f.linea}</td><td>{f.actividad}</td><td>{TIPOS[f.act?.tipo] || f.tipo}</td><td>{f.act ? fmt(f.act.fecha) : f.fecha}</td><td>{f.peso}</td>
                    <td>{f.act ? <Badge kind="impl">Válida</Badge> : <span className="text-xs text-red-700">{f.e.join('; ')}</span>}</td></tr>))}</tbody></Tabla>
            )}
            <div className="flex gap-2">
              <Btn variant="pri" disabled={!prev.validas.length} onClick={importar}>Importar {prev.validas.length} evaluaciones</Btn>
              <Btn onClick={() => setPrev(null)}>Descartar</Btn>
            </div>
          </div>
        )}
      </div>
      {onClose && <Btn onClick={onClose}>Cerrar</Btn>}
    </div>
  );
}
