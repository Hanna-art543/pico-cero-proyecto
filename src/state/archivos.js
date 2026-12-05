// Archivos adjuntos (sílabos) guardados en IndexedDB del navegador.
export const MAX_BYTES = 8 * 1024 * 1024;
const DB = 'cca_archivos', ST = 'silabos';
const abrir = () => new Promise((ok, no) => {
  if (typeof indexedDB === 'undefined') return no(new Error('Este navegador no permite guardar archivos.'));
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(ST);
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error || new Error('No se pudo abrir el almacenamiento.'));
});
const op = async (modo, fn) => {
  const d = await abrir();
  return new Promise((ok, no) => {
    const t = d.transaction(ST, modo), req = fn(t.objectStore(ST));
    t.oncomplete = () => { d.close(); ok(req?.result); };
    t.onerror = t.onabort = () => { d.close(); no(t.error || new Error('Error de almacenamiento.')); };
  });
};
export const claveArchivo = (sem, curso) => `${sem}|${curso}`;
export const guardarArchivo = (k, blob) => op('readwrite', (s) => s.put(blob, k));
export const obtenerArchivo = (k) => op('readonly', (s) => s.get(k));
export const borrarArchivo = (k) => op('readwrite', (s) => s.delete(k)).catch(() => {});
