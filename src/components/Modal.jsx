import { useEffect, useRef } from 'react';

const ICONO = {
  o: { cls: 'bg-emerald-100 text-emerald-700', d: 'M5 12.5l4.5 4.5L19 7.5' },
  e: { cls: 'bg-red-100 text-red-700', d: 'M6 6l12 12M18 6L6 18' },
  w: { cls: 'bg-amber-100 text-amber-700', d: 'M12 7v6M12 17h.01' },
  i: { cls: 'bg-stone-100 text-stone-600', d: 'M12 11v6M12 7.5h.01' },
};

/** Ventana de retroalimentación. `m`: { nivel, titulo, txt, lineas?, consejo?, acciones?, confirm?, okTxt?, cancelTxt?, danger? } */
export default function Modal({ m, onClose }) {
  const ok = useRef(null);
  const ic = ICONO[m.nivel] || ICONO.i;
  useEffect(() => {
    ok.current?.focus();
    const f = (e) => { if (e.key === 'Escape') onClose(false); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-stone-900/45 fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(false); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="modal-t" className="modal-in bg-white rounded-3xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-start gap-4">
          <span className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center ${ic.cls}`}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={ic.d} /></svg>
          </span>
          <div className="min-w-0">
            <h3 id="modal-t" className="text-lg font-semibold text-stone-900 leading-snug">{m.titulo}</h3>
            {m.txt && <p className="text-sm text-stone-600 mt-1.5">{m.txt}</p>}
            {m.lineas?.length > 0 && <ul className="mt-3 space-y-1 text-sm text-stone-700">{m.lineas.map((l, i) => <li key={i} className="bg-stone-50 rounded-lg px-3 py-1.5">{l}</li>)}</ul>}
            {m.consejo && <p className="mt-3 text-sm bg-amber-50 text-amber-900 rounded-xl px-3 py-2">{m.consejo}</p>}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2 mt-6">
          {m.confirm ? (
            <>
              <button type="button" onClick={() => onClose(false)} className="rounded-xl px-4 py-2 text-sm font-medium bg-stone-100 text-stone-800 hover:bg-stone-200">{m.cancelTxt || 'Cancelar'}</button>
              <button type="button" ref={ok} onClick={() => onClose(true)} className={`rounded-xl px-4 py-2 text-sm font-medium text-white ${m.danger ? 'bg-red-700 hover:bg-red-800' : 'bg-unsa-guinda hover:bg-unsa-oscuro'}`}>{m.okTxt || 'Confirmar'}</button>
            </>
          ) : (
            <>
              {(m.acciones || []).map((a) => <button key={a.txt} type="button" onClick={() => { onClose(true); a.onClick(); }} className="rounded-xl px-4 py-2 text-sm font-medium bg-stone-100 text-stone-800 hover:bg-stone-200">{a.txt}</button>)}
              <button type="button" ref={ok} onClick={() => onClose(true)} className="rounded-xl px-4 py-2 text-sm font-medium text-white bg-unsa-guinda hover:bg-unsa-oscuro">Entendido</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
