import { createContext, useContext, useReducer, useEffect, useState, useCallback, useMemo } from 'react';
import { reducer } from './reducer.js';
import { estadoInicial } from './seed.js';
import { PERMISOS } from './permisos.js';
import { DB } from './selectors.js';

const KEY = 'cca_react_v1';
const Ctx = createContext(null);

function cargar() {
  try { const s = localStorage.getItem(KEY); if (s) { const o = JSON.parse(s); if (o && o.v === 1) return o; } } catch { /* sin almacenamiento */ }
  return estadoInicial();
}

export function AppProvider({ children }) {
  const [state, rawDispatch] = useReducer(reducer, null, cargar);
  const [toasts, setToasts] = useState([]);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* lleno o bloqueado */ } }, [state]);

  const toast = useCallback((txt, nivel = 'o') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, txt, nivel }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  // Punto único de control de permisos por rol.
  const dispatch = useCallback((action) => {
    const roles = PERMISOS[action.type];
    if (roles && !(state.sesion && roles.includes(state.sesion.rol))) { toast('⛔ Acción no permitida para su rol', 'e'); return false; }
    rawDispatch(action); return true;
  }, [state.sesion, toast]);

  const value = useMemo(() => ({ state, dispatch, toast, toasts, db: DB(state), rol: state.sesion?.rol, user: state.sesion?.user }), [state, dispatch, toast, toasts]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
