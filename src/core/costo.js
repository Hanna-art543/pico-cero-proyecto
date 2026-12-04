import { wdIndex } from './dates.js';
import { puntos } from './model.js';

/**
 * costo(d) = Δ(d) + λ·|d−d0| + β·p·máx(0, d0−d) + μ·N_sob(d)   (PDF2 §5.4)
 * Cada término se devuelve por separado para poder mostrar el desglose.
 */
export function costoDia({ d, d0, S, m, peso: p, prm }) {
  const i0 = wdIndex(d0);
  const Cs = S.map((s) => puntos(m, s, d));
  const n = S.length || 1;
  const Cm = Cs.reduce((a, b) => a + b, 0) / n;
  const delta = Cs.reduce((t, c) => t + ((c + p) ** 2 - c * c), 0) / n;
  const dd = Math.abs(wdIndex(d) - i0);
  const lam = prm.lambda * dd;
  const adel = prm.beta * p * Math.max(0, i0 - wdIndex(d));
  const nsob = Cs.filter((c) => c + p > prm.K).length;
  const mus = prm.mu * nsob;
  return { d, Cs, Cm, delta, dd, lam, adel, nsob, mus, costo: delta + lam + adel + mus };
}
