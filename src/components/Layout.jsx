import { useApp } from '../state/AppContext.jsx';
import { MENU, NOMBRES, ROLES } from '../state/permisos.js';
import { nombreUsuario, SEMACT } from '../state/selectors.js';
import { fmtL } from '../core/index.js';
import { Btn } from './ui.jsx';

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
      {toasts.map((t) => <div key={t.id} className={`rounded-lg px-3 py-2 text-sm shadow-lg text-white ${t.nivel === 'e' ? 'bg-red-700' : 'bg-slate-800'}`}>{t.txt}</div>)}
    </div>
  );
}

export function GrupoSelect({ db, valor, onChange, cursos, conTodos }) {
  return (
    <select className="border border-slate-300 rounded-lg px-2 py-1 text-sm bg-white" value={valor || ''} onChange={(e) => onChange(e.target.value)}>
      {conTodos && <option value="TODOS">Todos los estudiantes</option>}
      {db.cursos.filter((c) => !cursos || cursos.includes(c.id)).map((c) => <option key={c.id} value={c.id}>Grupo de {c.corto}</option>)}
    </select>
  );
}

export default function Layout({ vista, setVista, children }) {
  const { state, dispatch, rol, db } = useApp();
  const notifs = state.notifs.filter((n) => n.para === state.sesion.user && !n.leida && n.sem === state.activo).length;
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-unsa-guinda text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div><b>Mapa de carga académica · EPIS UNSA</b><div className="text-xs opacity-80">Semestre {state.activo} · {SEMACT(state)?.nombre}</div></div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1">Hoy simulado:
            <input type="date" value={state.hoy} min={db.sem.inicio} max={db.sem.fin} onChange={(e) => dispatch({ type: 'SET_HOY', fecha: e.target.value })} className="text-slate-900 rounded px-1 py-0.5" />
          </label>
          <span>{ROLES[rol]} · <b>{nombreUsuario(state)}</b>{notifs > 0 && <span className="ml-1 bg-unsa-dorado text-black rounded-full px-1.5">🔔 {notifs}</span>}</span>
          <Btn sm onClick={() => dispatch({ type: 'LOGOUT' })}>Cerrar sesión</Btn>
        </div>
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <nav className="md:w-56 bg-white border-r border-slate-200 p-2 flex md:block gap-1 overflow-x-auto">
          {MENU[rol].map((k) => (
            <button key={k} onClick={() => setVista(k)} className={`block w-full text-left px-3 py-2 rounded-lg text-sm whitespace-nowrap ${vista === k ? 'bg-unsa-guinda text-white font-semibold' : 'hover:bg-slate-100'}`}>{NOMBRES[k]}</button>
          ))}
        </nav>
        <main className="flex-1 p-4 md:p-6 max-w-6xl w-full">{children}</main>
      </div>
      <Toasts />
    </div>
  );
}
