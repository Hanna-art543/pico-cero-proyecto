import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { ROLES } from '../state/permisos.js';
import { usuarios } from '../state/selectors.js';
import { Btn, Card, Field, inputCls } from './ui.jsx';
import { Toasts } from './Layout.jsx';

export default function Login() {
  const { state, dispatch } = useApp();
  const [rol, setRol] = useState('docente');
  const lista = usuarios(state, rol);
  const [user, setUser] = useState('');
  const sel = lista.some(([id]) => id === user) ? user : lista[0]?.[0] || '';
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold text-unsa-guinda mb-1">Mapa de carga académica</h1>
        <p className="text-sm text-slate-500 mb-4">Escuela Profesional de Ingeniería de Sistemas · UNSA</p>
        <Card title="Iniciar sesión">
          <p className="text-xs text-slate-500 mb-3">Acceso de demostración sin contraseña: elija el rol y el usuario. Los datos se guardan en este navegador.</p>
          <div className="space-y-3">
            <Field label="Rol"><select className={inputCls} value={rol} onChange={(e) => { setRol(e.target.value); setUser(''); }}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Usuario"><select className={inputCls} value={sel} onChange={(e) => setUser(e.target.value)}>{lista.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></Field>
            <Btn variant="pri" className="w-full" disabled={!sel} onClick={() => dispatch({ type: 'LOGIN', rol, user: sel })}>Entrar</Btn>
          </div>
        </Card>
      </div>
      <Toasts />
    </div>
  );
}
