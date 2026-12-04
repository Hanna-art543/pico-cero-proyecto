const TONOS = {
  o: 'bg-emerald-50 border-emerald-300 text-emerald-900', w: 'bg-amber-50 border-amber-300 text-amber-900',
  e: 'bg-red-50 border-red-300 text-red-900', i: 'bg-sky-50 border-sky-300 text-sky-900',
};
export const Msg = ({ nivel = 'i', children, className = '' }) => (
  <div className={`border rounded-lg px-3 py-2 text-sm my-2 ${TONOS[nivel] || TONOS.i} ${className}`}>{children}</div>
);

const BADGES = {
  dj: 'bg-blue-100 text-blue-800', vt: 'bg-orange-100 text-orange-800', impl: 'bg-emerald-100 text-emerald-800', parc: 'bg-amber-100 text-amber-800',
  pend: 'bg-red-100 text-red-800', reem: 'bg-slate-200 text-slate-600', star: 'bg-yellow-100 text-yellow-800', tent: 'bg-slate-100 text-slate-700',
};
export const Badge = ({ kind = 'tent', children }) => (
  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${BADGES[kind]}`}>{children}</span>
);

const CARD = { dj: 'border-l-4 border-l-blue-600', vt: 'border-l-4 border-l-orange-500', '': '' };
export const Card = ({ title, right, kind = '', children, className = '' }) => (
  <section className={`bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-4 ${CARD[kind]} ${className}`}>
    {(title || right) && (
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h3 className="font-semibold text-slate-800">{title}</h3><div className="flex flex-wrap items-center gap-2">{right}</div>
      </div>
    )}
    {children}
  </section>
);

const BTN = {
  def: 'bg-white border-slate-300 hover:bg-slate-50 text-slate-800', pri: 'bg-unsa-guinda border-unsa-guinda text-white hover:bg-unsa-oscuro',
  ok: 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700', vt: 'bg-orange-600 border-orange-600 text-white hover:bg-orange-700',
  danger: 'bg-white border-red-300 text-red-700 hover:bg-red-50',
};
export const Btn = ({ variant = 'def', sm, className = '', ...p }) => (
  <button type="button" {...p} className={`border rounded-lg font-medium disabled:opacity-40 disabled:cursor-not-allowed ${sm ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'} ${BTN[variant]} ${className}`} />
);

export const Field = ({ label, children, className = '' }) => (
  <label className={`block text-xs font-medium text-slate-600 ${className}`}>{label}<div className="mt-1 text-sm font-normal text-slate-900">{children}</div></label>
);
export const inputCls = 'w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white disabled:bg-slate-100';

export const Kpi = ({ valor, label }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-3"><div className="text-2xl font-bold text-unsa-guinda">{valor}</div><div className="text-xs text-slate-500">{label}</div></div>
);
export const Kpis = ({ children }) => <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">{children}</div>;

export const Titulo = ({ children, sub }) => (
  <div className="mb-4"><h2 className="text-xl font-bold text-slate-900">{children}</h2>{sub && <p className="text-sm text-slate-500">{sub}</p>}</div>
);
export const Formula = ({ children }) => <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs overflow-x-auto whitespace-pre-wrap">{children}</pre>;
export const Peso = ({ p }) => <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-800 text-white text-xs font-bold">{p}</span>;
export const Dot = ({ color }) => <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ background: color }} />;
export const Semaforo = ({ t }) => <span className="text-xs font-semibold" style={{ color: t.col }}>{t.t}</span>;
export const Tabla = ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>;

export function descargarTexto(nombre, texto, tipo = 'text/plain;charset=utf-8') {
  const b = new Blob([texto], { type: tipo }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
export const pc = (x) => Math.round(x) + ' %';
export const r1 = (x) => (Number.isInteger(+x) ? String(x) : (+x).toFixed(1).replace('.', ','));
export const r2 = (x) => (Number.isInteger(+x) ? String(x) : String(+(+x).toFixed(2)).replace('.', ','));
