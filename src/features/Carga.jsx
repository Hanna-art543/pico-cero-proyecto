import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { alcance, esEst, cursoDe, colorCurso } from '../state/selectors.js';
import { mapaPuntos, cargaGrupo, puntos, diasHabiles, addDays, fmtL, tono, enSem } from '../core/index.js';
import { Titulo, Card, Semaforo, Tabla, Formula, Dot, pc } from '../components/ui.jsx';
import { Barras, MapaCalor } from '../components/charts.jsx';
import { GrupoSelect } from '../components/Layout.jsx';

export default function Carga() {
  const { state, db, rol } = useApp();
  const [grupo, setGrupo] = useState(null);
  const A = alcance(state, grupo), m = mapaPuntos(db), prm = state.prm, K = prm.K;
  const serie = diasHabiles(db, state.hoy, 20).map((d) => ({ d, v: cargaGrupo(m, A.S, d, K) }));
  const picos = serie.filter((x) => x.v >= prm.verde).sort((a, b) => b.v - a.v);
  const U = state.ultimo;
  const nW = Math.ceil(((new Date(db.sem.fin) - new Date(db.sem.inicio)) / 864e5 + 1) / 7);
  const cs = db.cursos.filter((c) => !c.externo);
  const sem = Array.from({ length: nW }, (_, w) => {
    const ini = addDays(db.sem.inicio, w * 7), fin = addDays(ini, 6);
    const por = cs.map((c) => db.acts.filter((a) => a.curso === c.id && a.fecha >= ini && a.fecha <= fin).reduce((t, a) => t + a.peso, 0));
    return { w: w + 1, por, col: por.filter((x) => x >= 5).length >= 2 };
  });
  const mx = Math.max(1, ...sem.map((s) => s.por.reduce((a, b) => a + b, 0))), ih = 170, bw = 30, W = 40 + nW * (bw + 10);
  return (
    <>
      <Titulo sub={`Mapa de carga · ${A.etiqueta}`}>Carga académica</Titulo>
      {!esEst(rol) && <div className="mb-3"><GrupoSelect db={db} valor={A.grupo} onChange={setGrupo} cursos={A.cursos} conTodos={rol === 'coord'} /></div>}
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
      {rol === 'coord' && (
        <Card title="Carga por semana de los cursos (suma de pesos, apilada)">
          <div className="overflow-x-auto">
            <svg className="chart" viewBox={`0 0 ${W} 230`} width="100%" style={{ maxWidth: 820 }}>
              {sem.map((s, i) => {
                let y = ih + 20; const x = 40 + i * (bw + 10);
                return <g key={s.w}>
                  {s.por.map((v, j) => { const hh = (ih * v) / mx; y -= hh; return v ? <rect key={j} x={x} y={y} width={bw} height={hh} fill={colorCurso(db, cs[j].id)}><title>{`Semana ${s.w} · ${cs[j].corto}: ${v} pts`}</title></rect> : null; })}
                  {s.col && <text x={x + bw / 2} y={y - 4} textAnchor="middle" style={{ fill: '#C62828', fontWeight: 700 }}>⚠</text>}
                  <text x={x + bw / 2} y={ih + 34} textAnchor="middle">S{s.w}</text>
                </g>;
              })}
              <line className="ax" x1="36" x2={W} y1={ih + 20} y2={ih + 20} />
            </svg>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">{cs.map((c) => <span key={c.id}><Dot color={colorCurso(db, c.id)} />{c.corto}</span>)}<span className="text-red-700">⚠ Colisión: 2 o más cursos con carga alta (≥ 5 pts) la misma semana</span></div>
          {sem.some((s) => s.col) && <p className="text-sm text-red-800 mt-2">Colisión en: {sem.filter((s) => s.col).map((s) => `semana ${s.w} (${cs.filter((c, j) => s.por[j] >= 5).map((c) => c.corto).join(' + ')})`).join(' · ')}</p>}
        </Card>
      )}
      <Card title="¿Cómo se calcula?">
        <Formula>{`C_s(d)     = Σ p(a)                         suma de pesos de las actividades del estudiante s en el día d
carga_s(d) = mín(100 %, 100 · C_s(d) / K)      K = ${K} puntos de capacidad diaria (valor de prueba)
G(d)       = promedio de carga_s(d)            sobre los estudiantes del grupo (|S| = ${A.S.length})`}</Formula>
      </Card>
    </>
  );
}
