import { useState, useEffect } from 'react';
import { AppProvider, useApp } from './state/AppContext.jsx';
import { MENU } from './state/permisos.js';
import Login from './components/Login.jsx';
import Layout from './components/Layout.jsx';
import Resumen from './features/Resumen.jsx';
import MisCursos from './features/MisCursos.jsx';
import Registrar from './features/Registrar.jsx';
import Encuestas from './features/Encuestas.jsx';
import Feriados from './features/Feriados.jsx';
import Cronograma from './features/Cronograma.jsx';
import MiCronograma from './features/MiCronograma.jsx';
import Carga from './features/Carga.jsx';
import Seguimiento from './features/Seguimiento.jsx';
import Ciclo from './features/Ciclo.jsx';
import Semestres from './features/Semestres.jsx';
import Mecanismos from './features/Mecanismos.jsx';
import Actividad from './features/Actividad.jsx';
import Simulacion from './features/Simulacion.jsx';

const VISTAS = { resumen: Resumen, miscursos: MisCursos, registrar: Registrar, encuestas: Encuestas, cronograma: Cronograma, feriados: Feriados, mio: MiCronograma,
  carga: Carga, seguimiento: Seguimiento, ciclo: Ciclo, semestres: Semestres, mecanismos: Mecanismos, actividad: Actividad, simulacion: Simulacion };

function Shell() {
  const { state, rol } = useApp();
  const [vista, setVista] = useState('resumen');
  const permitida = rol && MENU[rol].includes(vista);
  useEffect(() => { if (rol && !permitida) setVista(MENU[rol][0]); }, [rol, permitida]);
  if (!state.sesion) return <Login />;
  const V = VISTAS[permitida ? vista : MENU[rol][0]];
  return <Layout vista={vista} setVista={setVista}><V irA={setVista} /></Layout>;
}

export default function App() {
  return <AppProvider><Shell /></AppProvider>;
}
