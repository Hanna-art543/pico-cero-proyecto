import { useApp } from '../state/AppContext.jsx';
import { Titulo, Card } from '../components/ui.jsx';
import Calendario from '../components/Calendario.jsx';

export default function Cronograma() {
  const { state, db } = useApp();
  const cursos = db.cursos.map((c) => c.id);
  return (
    <>
      <Titulo sub="Actividades de los cursos del periodo.">Cronograma general</Titulo>
      <Card title="Calendario"><Calendario db={db} cursos={cursos} prm={state.prm} hoy={state.hoy} /></Card>
    </>
  );
}
