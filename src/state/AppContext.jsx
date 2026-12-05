import { createContext, useContext, useReducer, useEffect, useState, useCallback, useMemo } from 'react';
import { reducer } from './reducer.js';
import { estadoInicial, planInicial } from './seed.js';
import { PERMISOS } from './permisos.js';
import { DB } from './selectors.js';
import Modal from '../components/Modal.jsx';

const KEY = 'cca_react_v1';
const Ctx = createContext(null);
const TITULOS = { o: 'Listo', e: 'No se pudo completar', w: 'Atención', i: 'Información' };

function cargar() {
  try { const s = localStorage.getItem(KEY); if (s) { const o = JSON.parse(s); if (o && o.v === 1) return o.plan ? o : { ...o, plan: planInicial() }; } } catch { /* sin almacenamiento */ }
  return estadoInicial();
}

export function AppProvider({ children }) {
  const [state, rawDispatch] = useReducer(reducer, null, cargar);
  const [cola, setCola] = useState([]);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* lleno o bloqueado */ } }, [state]);

  /** Abre una ventana de retroalimentación. Devuelve una promesa con lo que respondió la persona (true / false). */
  const modal = useCallback((m) => new Promise((res) => setCola((c) => [...c, { id: Math.random().toString(36).slice(2), res, ...m }])), []);
  /** Atajo con la firma anterior: toast(texto, nivel, titulo?). Ahora se muestra como modal. */
  const toast = useCallback((txt, nivel = 'o', titulo) => modal({ nivel, titulo: titulo || TITULOS[nivel], txt: String(txt).replace(/^[✔✖⛔📣]\s*/u, '') }), [modal]);
  /** Pide confirmación antes de una acción delicada. */
  const confirmar = useCallback((m) => modal({ nivel: 'w', confirm: true, ...m }), [modal]);
  const actual = cola[0];

  // Punto único de control de permisos por rol.
  const dispatch = useCallback((action) => {
    const roles = PERMISOS[action.type];
    if (roles && !(state.sesion && roles.includes(state.sesion.rol))) { toast('Esta acción no está permitida para su rol.', 'e', 'Acción no permitida'); return false; }
    rawDispatch(action); return true;
  }, [state.sesion, toast]);

  const value = useMemo(() => ({ state, dispatch, toast, modal, confirmar, db: DB(state), rol: state.sesion?.rol, user: state.sesion?.user }), [state, dispatch, toast, modal, confirmar]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {actual && <Modal key={actual.id} m={actual} onClose={(v) => { actual.res(v); setCola((c) => c.slice(1)); }} />}
    </Ctx.Provider>
  );
}

export const useApp = () => useContext(Ctx);
