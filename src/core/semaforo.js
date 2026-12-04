/** Semáforo de carga (PDF1 §5 / PDF2 §4): verde < verde%, amarillo verde–(rojo-1)%, rojo ≥ rojo%. Umbrales a validar. */
export function tono(prm, v) {
  if (v >= prm.rojo) return { id: 'rojo', t: '■ Rojo', col: '#C62828' };
  if (v >= prm.verde) return { id: 'amarillo', t: '▲ Amarillo', col: '#E0A800' };
  return { id: 'verde', t: '● Verde', col: '#2E7D32' };
}
