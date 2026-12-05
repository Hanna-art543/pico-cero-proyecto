/* Paleta: guinda como color de marca, grises neutros (stone) y verde / ámbar / rojo SOLO para estados, alertas y confirmaciones. */
const TONOS = {
  o: 'bg-emerald-50 text-emerald-900', w: 'bg-amber-50 text-amber-900',
  e: 'bg-red-50 text-red-900', i: 'bg-stone-100 text-stone-700',
};
export const Msg = ({ nivel = 'i', children, className = '' }) => (
  <div className={`rounded-xl px-3.5 py-2.5 text-sm my-2 ${TONOS[nivel] || TONOS.i} ${className}`}>{children}</div>
);

const BADGES = {
  dj: 'bg-unsa-guinda/10 text-unsa-guinda', vt: 'bg-unsa-guinda/10 text-unsa-guinda', impl: 'bg-emerald-100 text-emerald-800', parc: 'bg-amber-100 text-amber-800',
  pend: 'bg-red-100 text-red-800', reem: 'bg-stone-200 text-stone-600', star: 'bg-unsa-guinda text-white', tent: 'bg-stone-100 text-stone-600',
};
export const Badge = ({ kind = 'tent', children }) => (
  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${BADGES[kind]}`}>{children}</span>
);

/** `kind` se conserva por compatibilidad, pero ya no pinta bordes de color. */
export const Card = ({ title, right, children, className = '' }) => (
  <section className={`bg-white rounded-2xl p-5 mb-4 ${className}`}>
    {(title || right) && (
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-semibold text-stone-800">{title}</h3><div className="flex flex-wrap items-center gap-2">{right}</div>
      </div>
    )}
    {children}
  </section>
);

const BTN = {
  def: 'bg-stone-100 text-stone-800 hover:bg-stone-200', pri: 'bg-unsa-guinda text-white hover:bg-unsa-oscuro',
  danger: 'bg-white text-red-700 hover:bg-red-50',
};
BTN.ok = BTN.pri; BTN.vt = BTN.pri;
export const Btn = ({ variant = 'def', sm, className = '', ...p }) => (
  <button type="button" {...p} className={`rounded-xl font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${sm ? 'px-2.5 py-1 text-xs' : 'px-4 py-2 text-sm'} ${BTN[variant]} ${className}`} />
);

/** Selector en forma de botones (reemplaza a los <select> con pocas opciones). opciones: [{ v, label, sub? }] */
export const Chips = ({ opciones, valor, onChange, disabled, className = '' }) => (
  <div className={`flex flex-wrap gap-1.5 ${className}`} role="radiogroup">
    {opciones.map((o) => {
      const on = valor === o.v;
      return (
        <button key={o.v} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => onChange(o.v)}
          className={`px-3.5 py-1.5 rounded-full text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${on ? 'bg-unsa-guinda text-white font-medium' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}>
          {o.label}{o.sub != null && <span className={`ml-1.5 text-xs ${on ? 'text-white/70' : 'text-stone-400'}`}>{o.sub}</span>}
        </button>
      );
    })}
  </div>
);

export const Field = ({ label, children, className = '' }) => (
  <label className={`block text-xs font-medium text-stone-500 ${className}`}>{label}<div className="mt-1.5 text-sm font-normal text-stone-900">{children}</div></label>
);
export const inputCls = 'w-full rounded-xl bg-stone-100 px-3 py-2 text-sm border border-transparent focus:bg-white focus:border-unsa-guinda disabled:opacity-60';

export const Kpi = ({ valor, label }) => (
  <div className="bg-white rounded-2xl p-4"><div className="text-2xl font-semibold text-unsa-guinda">{valor}</div><div className="text-xs text-stone-500 mt-0.5">{label}</div></div>
);
export const Kpis = ({ children }) => <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">{children}</div>;

export const Titulo = ({ children, sub }) => (
  <div className="mb-5"><h2 className="text-2xl font-semibold text-stone-900">{children}</h2>{sub && <p className="text-sm text-stone-500 mt-1 max-w-3xl">{sub}</p>}</div>
);
export const Formula = ({ children }) => <pre className="bg-stone-50 rounded-xl p-3 text-xs overflow-x-auto whitespace-pre-wrap">{children}</pre>;
export const Peso = ({ p }) => <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-stone-800 text-white text-xs font-semibold">{p}</span>;
export const Dot = ({ color }) => <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ background: color }} />;
export const Semaforo = ({ t }) => <span className="text-xs font-semibold" style={{ color: t.col }}>{t.t}</span>;
export const Tabla = ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>;
export const Vacio = ({ children }) => <p className="text-sm text-stone-400 py-2">{children}</p>;

export function descargarTexto(nombre, texto, tipo = 'text/plain;charset=utf-8') {
  const b = new Blob([texto], { type: tipo }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
export const pc = (x) => Math.round(x) + ' %';
export const r1 = (x) => (Number.isInteger(+x) ? String(x) : (+x).toFixed(1).replace('.', ','));
export const r2 = (x) => (Number.isInteger(+x) ? String(x) : String(+(+x).toFixed(2)).replace('.', ','));
