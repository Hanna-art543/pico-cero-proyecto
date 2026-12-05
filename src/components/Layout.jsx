import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { MENU, NOMBRES, ROLES } from '../state/permisos.js';
import { nombreUsuario, SEMACT, alcance, esEst, cursoDe } from '../state/selectors.js';
import { fmt, fmtL, afecta, addDays, estadoEnc, semanasSem, estadoSemanal, cicloEstudiante, regSemanal } from '../core/index.js';
import { Btn, Chips, Peso } from './ui.jsx';
import Guia from './Guia.jsx';

/** Selector de grupo (curso) en forma de botones. */
export function GrupoSelect({ db, valor, onChange, cursos, conTodos }) {
  const ops = [...(conTodos ? [{ v: 'TODOS', label: 'Todos' }] : []), ...db.cursos.filter((c) => !cursos || cursos.includes(c.id)).map((c) => ({ v: c.id, label: c.corto }))];
  return <Chips opciones={ops} valor={valor || ''} onChange={onChange} />;
}

/** Columna derecha: información pequeña de apoyo, visible en todas las pantallas. */
function PanelLateral({ irA }) {
  const { state, dispatch, db, rol, user } = useApp();
  const hoy = state.hoy, est = esEst(rol), A = alcance(state, null);
  const prox = db.acts.filter((a) => A.cursos.includes(a.curso) && (!est || afecta(a, user, db)) && a.fecha >= hoy && a.fecha <= addDays(hoy, 21)).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 5);
  const yoE = est && db.estudiantes.find((x) => x.id === user), cic = yoE && cicloEstudiante(state.plan, db, yoE), wAb = cic && semanasSem(db).find((w) => estadoSemanal(w, hoy) === 'abierta');
  const semPend = wAb && !regSemanal(db, wAb.ini, cic).part.includes(user) ? 1 : 0;
  const abiertas = [...db.encuestas.filter((e) => A.cursos.includes(e.curso) && estadoEnc(e, hoy) === 'abierta'), ...Array(semPend).fill({})];
  const notifs = state.notifs.filter((n) => n.para === user && !n.leida && n.sem === state.activo);
  return (
    <aside data-tour="rail" className="hidden xl:block w-72 shrink-0 p-6 pl-0 space-y-6 text-sm">
      <div>
        <div className="text-xs text-stone-400">Hoy (simulado)</div>
        <div className="text-lg font-semibold text-stone-800">{fmtL(hoy)}</div>
        <div className="text-xs text-stone-500">Periodo {state.activo}</div>
      </div>
      <div>
        <div className="text-xs font-medium text-stone-400 mb-2">Próximas actividades</div>
        {prox.length ? <ul className="space-y-2">{prox.map((a) => (
          <li key={a.id} className="flex items-center gap-2.5">
            <span className="w-1 self-stretch rounded-full" style={{ background: cursoDe(db, a.curso).color }} />
            <div className="min-w-0 flex-1"><div className="truncate text-stone-800">{a.nombre}</div><div className="text-xs text-stone-500">{cursoDe(db, a.curso).corto} · {fmt(a.fecha)}</div></div>
            <Peso p={a.peso} />
          </li>))}</ul> : <p className="text-xs text-stone-400">Nada en los próximos 21 días.</p>}
      </div>
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-stone-400 mb-1">Pendientes</div>
        <button type="button" onClick={() => irA('encuestas')} className="w-full flex justify-between text-left text-stone-700 hover:text-unsa-guinda"><span>Encuestas abiertas</span><b>{abiertas.length}</b></button>
        <div className="flex justify-between text-stone-700"><span>Notificaciones sin leer</span><b>{notifs.length}</b></div>
        {notifs.length > 0 && <Btn sm onClick={() => dispatch({ type: 'NOTIF_READ' })}>Marcar como leídas</Btn>}
      </div>
      <div>
        <div className="text-xs font-medium text-stone-400 mb-2">Semáforo de carga</div>
        <div className="flex gap-3 text-xs text-stone-600">
          <span><i className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: '#2E7D32' }} />Baja</span>
          <span><i className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: '#E0A800' }} />Media</span>
          <span><i className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: '#C62828' }} />Alta</span>
        </div>
      </div>
    </aside>
  );
}

export default function Layout({ vista, setVista, children }) {
  const { state, dispatch, rol, db } = useApp();
  const [guia, setGuia] = useState(false);
  const notifs = state.notifs.filter((n) => n.para === state.sesion.user && !n.leida && n.sem === state.activo).length;
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white px-5 h-14 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-unsa-guinda shrink-0" />
          <div className="min-w-0"><div className="font-semibold text-stone-900 leading-tight truncate">Mapa de carga académica</div><div className="text-[11px] text-stone-400 leading-tight truncate">EPIS UNSA · {SEMACT(state)?.nombre}</div></div>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <label data-tour="hoy" className="hidden md:flex items-center gap-2 text-xs text-stone-500">Hoy simulado
            <input type="date" value={state.hoy} min={db.sem.inicio} max={db.sem.fin} onChange={(e) => dispatch({ type: 'SET_HOY', fecha: e.target.value })} className="rounded-lg bg-stone-100 px-2 py-1 text-stone-800" />
          </label>
          <div className="hidden sm:block text-right leading-tight">
            <div className="text-stone-800">{nombreUsuario(state)}{notifs > 0 && <span className="ml-2 text-[11px] bg-unsa-guinda text-white rounded-full px-1.5 py-0.5">{notifs}</span>}</div>
            <div className="text-[11px] text-stone-400">{ROLES[rol]}</div>
          </div>
          <div className="relative group" data-tour="ayuda">
            <button type="button" aria-label="Ayuda: vista guiada" onClick={() => setGuia(true)} className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 font-semibold hover:bg-unsa-guinda hover:text-white focus:bg-unsa-guinda focus:text-white transition-colors">?</button>
            <div className="absolute right-0 top-full pt-2 hidden group-hover:block group-focus-within:block z-40">
              <div className="w-60 bg-white rounded-2xl shadow-xl p-4">
                <p className="font-medium text-stone-800">¿Quieres empezar la vista guiada?</p>
                <p className="text-xs text-stone-500 mt-1 mb-3">Un recorrido rápido para conocer cómo funciona la aplicación como {ROLES[rol].toLowerCase()}.</p>
                <Btn sm variant="pri" onClick={() => setGuia(true)}>Empezar</Btn>
              </div>
            </div>
          </div>
          <button type="button" onClick={() => dispatch({ type: 'LOGOUT' })} className="text-xs text-stone-500 hover:text-unsa-guinda">Salir</button>
        </div>
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <nav data-tour="menu" className="md:w-56 shrink-0 p-3 md:p-4 flex md:block gap-1 overflow-x-auto md:space-y-0.5">
          {MENU[rol].map((k) => (
            <button key={k} data-tour={'nav-' + k} onClick={() => setVista(k)} className={`block w-full text-left px-3 py-2 rounded-xl text-sm whitespace-nowrap transition-colors ${vista === k ? 'bg-white text-unsa-guinda font-medium' : 'text-stone-600 hover:bg-white/60'}`}>{NOMBRES[k]}</button>
          ))}
        </nav>
        <main data-tour="pagina" className="flex-1 min-w-0 p-4 md:p-6">{children}</main>
        <PanelLateral irA={setVista} />
      </div>
      {guia && <Guia rol={rol} setVista={setVista} onClose={() => setGuia(false)} />}
    </div>
  );
}
