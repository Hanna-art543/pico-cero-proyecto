import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { ROLES } from '../state/permisos.js';
import { usuarios } from '../state/selectors.js';
import { Btn, Chips, Field, inputCls } from './ui.jsx';

export default function Login() {
  const { state, dispatch } = useApp();
  const [rol, setRol] = useState('docente');
  const lista = usuarios(state, rol);
  const [user, setUser] = useState('');
  const sel = lista.some(([id]) => id === user) ? user : lista[0]?.[0] || '';
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <img src="/logo.png" alt="Escudo de la Universidad Nacional de San Agustín de Arequipa" className="h-24 w-auto mb-5" />
        <h1 className="text-3xl font-semibold text-stone-900 mb-1">Mapa de carga académica</h1>
        <p className="text-sm text-stone-500 mb-6">Escuela Profesional de Ingeniería de Sistemas · UNSA</p>
        <div className="bg-white rounded-3xl p-6 space-y-5">
          <Field label="¿Quién eres?"><Chips opciones={Object.entries(ROLES).map(([v, label]) => ({ v, label }))} valor={rol} onChange={(v) => { setRol(v); setUser(''); }} /></Field>
          <Field label="Usuario"><select className={inputCls} value={sel} onChange={(e) => setUser(e.target.value)}>{lista.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></Field>
          <Btn variant="pri" className="w-full" disabled={!sel} onClick={() => dispatch({ type: 'LOGIN', rol, user: sel })}>Entrar</Btn>
          <p className="text-xs text-stone-400">Acceso de demostración sin contraseña. Los datos se guardan en este navegador.</p>
        </div>
      </div>
    </div>
  );
}
