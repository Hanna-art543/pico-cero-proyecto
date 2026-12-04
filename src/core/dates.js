// Fechas como cadenas ISO 'AAAA-MM-DD', calculadas en UTC para evitar errores de huso horario.
const DAY = 864e5;
export const toD = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const toISO = (dt) => dt.toISOString().slice(0, 10);
export const addDays = (iso, n) => toISO(new Date(toD(iso).getTime() + n * DAY));
export const dow = (iso) => toD(iso).getUTCDay();
export const isWeekend = (iso) => { const w = dow(iso); return w === 0 || w === 6; };
export const diff = (a, b) => Math.round((toD(b) - toD(a)) / DAY);
export const validISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(toD(s)) === s;

export const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const DIASL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const fmt = (iso) => (iso ? `${DIAS[dow(iso)]} ${iso.slice(8)}/${iso.slice(5, 7)}` : '—');
export const fmtL = (iso) => (iso ? `${DIASL[dow(iso)]} ${iso.slice(8)}/${iso.slice(5, 7)}` : '—');
export const fmtF = (iso) => (iso ? `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—');

// Índice de días hábiles (lun–vie), anclado a un lunes. Permite medir distancias en días hábiles.
const ANCLA = '2020-01-06';
export const wdIndex = (iso) => { const n = diff(ANCLA, iso); return Math.floor(n / 7) * 5 + Math.min(((n % 7) + 7) % 7, 5); };
export const wdISO = (i) => addDays(ANCLA, Math.floor(i / 5) * 7 + (i % 5));
export const semana = (sem, iso) => Math.floor(diff(sem.inicio, iso) / 7) + 1;
export const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
