import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { alcance, esEst, cursoDe } from '../state/selectors.js';
import { mapaPuntos, cargaGrupo, puntos, diasHabiles, fmtL, tono, enSem } from '../core/index.js';
import { Titulo, Card, Semaforo, Tabla, Formula, pc } from '../components/ui.jsx';
import { Barras, MapaCalor } from '../components/charts.jsx';
import CargaSemestral from './CargaSemestral.jsx';
import { GrupoSelect } from '../components/Layout.jsx';

function CargaGrupo() {
  const { state, db, rol } = useApp();
  const [grupo, setGrupo] = useState(null);
  const A = alcance(state, grupo), m = mapaPuntos(db), prm = state.prm, K = prm.K;
  const serie = diasHabiles(db, state.hoy, 20).map((d) => ({ d, v: cargaGrupo(m, A.S, d, K) }));
  const picos = serie.filter((x) => x.v >= prm.verde).sort((a, b) => b.v - a.v);
  const U = state.ultimo;
  return (
    <>
      <Titulo sub={`Mapa de carga · ${A.etiqueta}`}>Carga académica</Titulo>
      {!esEst(rol) && <div className="mb-3"><GrupoSelect db={db} valor={A.grupo} onChange={setGrupo} cursos={A.cursos} conTodos={false} /></div>}
      <Card title="Mapa de calor: días × semanas (G(d) en %)">
        <MapaCalor db={db} S={A.S} m={m} prm={prm} />
        <p className="text-xs text-stone-500 mt-2">Verde &lt; {prm.verde} % · amarillo {prm.verde}–{prm.rojo - 1} % · rojo ≥ {prm.rojo} % · tramado = feriado. {rol === 'docente' && 'Solo datos agregados del grupo.'}</p>
      </Card>
      {!esEst(rol) && (
        <>
          <div className="grid md:grid-cols-2 gap-4">
            <Card title="Carga del grupo por día (próximas 4 semanas)">{serie.length ? <Barras data={serie} prm={prm} /> : <p className="text-sm text-stone-500">Sin días hábiles restantes.</p>}</Card>
            <Card title="Días en pico">
              {picos.length ? <Tabla><thead><tr><th>Día</th><th>Carga</th><th>Sobre K</th></tr></thead><tbody>{picos.map((x) => (
                <tr key={x.d}><td>{fmtL(x.d)}</td><td>{pc(x.v)} <Semaforo t={tono(prm, x.v)} /></td><td>{A.S.filter((s) => puntos(m, s, x.d) > K).length} de {A.S.length}</td></tr>))}</tbody></Tabla>
                : <p className="text-sm text-stone-500">Sin picos.</p>}
            </Card>
          </div>
          {U && (rol === 'coord' || A.cursos.includes(U.curso)) && (
            <Card kind="dj" title={`Antes / después de la última actividad confirmada (${cursoDe(db, U.curso).corto}, ${fmtL(U.fecha)})`}>
              <Barras data={U.dias.map((d, i) => ({ d, v: U.antes[i], v2: U.despues[i], hl: d === U.fecha }))} prm={prm} />
            </Card>
          )}
        </>
      )}
      <Card title="¿Cómo se calcula?">
        <Formula>{`C_s(d)     = Σ p(a)                         suma de pesos de las actividades del estudiante s en el día d
carga_s(d) = mín(100 %, 100 · C_s(d) / K)      K = ${K} puntos de capacidad diaria (valor de prueba)
G(d)       = promedio de carga_s(d)            sobre los estudiantes del grupo (|S| = ${A.S.length})`}</Formula>
      </Card>
    </>
  );
}

export default function Carga() {
  const { rol } = useApp();
  return rol === 'coord' ? <CargaSemestral /> : <CargaGrupo />;
}
