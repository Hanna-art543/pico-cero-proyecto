import { fmt, fmtF, validISO, fechasEncuesta, ENCUESTA_TIPO, PRM_DEF, construirDB, validarLimite, semanasSem, estadoSemanal, cicloEstudiante } from '../core/index.js';
import { PREG_BASE, estadoInicial } from './seed.js';

const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ahora = () => new Date().toLocaleString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function addLog(s, txt) {
  s.log.unshift({ t: `${fmt(s.hoy)} · ${ahora()}`, txt });
  if (s.log.length > 300) s.log.length = 300;
}
const matric = (db, c) => db.estudiantes.filter((x) => x.cursos.includes(c)).map((x) => x.id);
const nomCurso = (db, id) => (db.cursos.find((c) => c.id === id) || { corto: id }).corto;

/** Reductor puro: cada acción trabaja sobre una copia del estado. */
export function reducer(state, a) {
  if (a.type === 'RESET_ALL') return estadoInicial();
  const s = clone(state);
  const db = s.dbs[s.activo];
  switch (a.type) {
    case 'LOGIN': s.sesion = { rol: a.rol, user: a.user }; break;
    case 'LOGOUT': s.sesion = null; break;
    case 'SET_HOY': if (validISO(a.fecha)) { s.hoy = a.fecha; addLog(s, `Fecha simulada cambiada a ${fmtF(a.fecha)}.`); } break;
    case 'SET_PRM': { const n = +a.valor; if (!isNaN(n) && n >= 0 && a.k in PRM_DEF) s.prm[a.k] = n; break; }
    case 'RESET_PRM': s.prm = { ...PRM_DEF }; break;
    case 'SEM_ACTIVATE': if (s.dbs[a.id]) { s.activo = a.id; addLog(s, `Coordinación activó el semestre ${a.id}.`); } break;

    case 'ACT_CONFIRM': {
      const f = a.form; let txt, act;
      if (f.excluir) {
        act = db.acts.find((x) => x.id === f.excluir); const previa = act.fecha; act.fecha = f.fecha;
        txt = `Cambio de fecha de «${act.nombre}» (${nomCurso(db, act.curso)}): ${fmt(previa)} → ${fmt(f.fecha)}; el peso ${act.peso} se conserva.`;
        const e = db.encuestas.find((x) => x.actId === act.id);
        if (e) { const fe = fechasEncuesta(act, s.prm); e.apertura = fe.apertura; e.cierre = fe.cierre; }
        s.avisos.unshift({ sem: s.activo, curso: act.curso, nombre: act.nombre, de: previa, a: f.fecha, enviado: false });
      } else {
        if (!validarLimite(db, { curso: f.curso, tipo: f.tipo, nombre: f.nombre }).ok) return state; // máx. 3 exámenes + 1 sustitutorio por curso
        act = { id: 'A' + (++db.seq), curso: f.curso, nombre: f.nombre || 'Actividad', tipo: f.tipo, fecha: f.fecha, peso: +f.peso, origen: 'docente', docente: s.sesion.user };
        db.acts.push(act);
        txt = `${(db.docentes[s.sesion.user] || { nombre: s.sesion.user }).nombre} registró «${act.nombre}» (${nomCurso(db, f.curso)}, peso ${f.peso}) para el ${fmt(f.fecha)}${a.etiqueta ? ' ' + a.etiqueta : ''}.`;
        if (f.crearEnc && ENCUESTA_TIPO[act.tipo]) {
          const fe = fechasEncuesta(act, s.prm);
          db.encuestas.push({ id: 'S' + (++db.seqE), curso: act.curso, actId: act.id, titulo: `Carga académica – ${act.nombre}`, preguntas: [{ ...PREG_BASE }], apertura: fe.apertura, cierre: fe.cierre,
            estado: 'publicada', creador: s.sesion.user, creada: s.hoy, publicada: s.hoy, participantes: [], respuestas: [] });
          txt += ` Encuesta de carga publicada (se abre el ${fmt(fe.apertura)}).`;
        }
      }
      s.ultimo = a.ultimo || s.ultimo; addLog(s, txt); break;
    }
    case 'ACT_UPDATE': { const x = db.acts.find((y) => y.id === a.id); if (x) {
      if (!validarLimite(db, { curso: x.curso, tipo: a.tipo, nombre: a.nombre, excluirId: x.id }).ok) return state; Object.assign(x, { nombre: a.nombre, tipo: a.tipo, peso: +a.peso }); addLog(s, `Se editó «${x.nombre}» (${nomCurso(db, x.curso)}): peso ${x.peso}.`); } break; }
    case 'ACT_DELETE': {
      const x = db.acts.find((y) => y.id === a.id); if (!x) break;
      db.acts = db.acts.filter((y) => y.id !== a.id);
      db.encuestas = db.encuestas.filter((e) => e.actId !== a.id || e.respuestas.length);
      db.encuestas.forEach((e) => { if (e.actId === a.id) e.actId = null; });
      addLog(s, `Se eliminó «${x.nombre}» (${nomCurso(db, x.curso)}).`); break;
    }
    case 'SEMANAL_RESPOND': {
      const est = db.estudiantes.find((x) => x.id === s.sesion.user), w = semanasSem(db).find((x) => x.ini === a.ini);
      if (!est || !w || estadoSemanal(w, s.hoy) !== 'abierta') return state;
      const ciclo = cicloEstudiante(s.plan, db, est), v = +a.v;
      if (!ciclo || !(Number.isInteger(v) && v >= 1 && v <= 5)) return state;
      db.semanal = db.semanal || {}; db.semanal[w.ini] = db.semanal[w.ini] || {};
      const r = (db.semanal[w.ini][ciclo] = db.semanal[w.ini][ciclo] || { resp: [], part: [] });
      if (r.part.includes(est.id)) return state;
      r.part.push(est.id); r.resp.push(v);   // la respuesta se guarda sin el autor: solo queda registrado que participó
      break;
    }
    case 'FERIADO_ADD': if (!db.holidays.some((h) => h.fecha === a.fecha)) { db.holidays.push({ fecha: a.fecha, nombre: a.nombre, tipo: a.tipo }); db.holidays.sort((x, y) => x.fecha.localeCompare(y.fecha)); addLog(s, `Coordinación registró el feriado ${fmt(a.fecha)} (${a.nombre}).`); } break;
    case 'FERIADO_DEL': db.holidays = db.holidays.filter((h) => h.fecha !== a.fecha); addLog(s, `Coordinación quitó el feriado ${fmt(a.fecha)}.`); break;

    case 'ENC_SAVE': {
      const E = a.enc; const datos = { curso: E.curso, actId: E.actId || null, titulo: E.titulo.trim(), preguntas: E.preguntas, apertura: E.apertura, cierre: E.cierre };
      let e;
      if (E.editId) { e = db.encuestas.find((x) => x.id === E.editId); Object.assign(e, datos); }
      else { e = { id: 'S' + (++db.seqE), ...datos, estado: 'borrador', creador: s.sesion.user, creada: s.hoy, participantes: [], respuestas: [] }; db.encuestas.push(e); }
      if (a.publicar) { e.estado = 'publicada'; e.publicada = s.hoy; }
      addLog(s, `${a.quien} ${a.publicar ? 'publicó' : 'guardó como borrador'} la encuesta «${e.titulo}» (${nomCurso(db, e.curso)}, ${fmtF(e.apertura)}–${fmtF(e.cierre)}).`); break;
    }
    case 'ENC_PUBLISH': { const e = db.encuestas.find((x) => x.id === a.id); if (e) { e.estado = 'publicada'; e.publicada = s.hoy; addLog(s, `Se publicó la encuesta «${e.titulo}».`); } break; }
    case 'ENC_CLOSE': { const e = db.encuestas.find((x) => x.id === a.id); if (e) { e.estado = 'cerrada'; addLog(s, `Se cerró la encuesta «${e.titulo}».`); } break; }
    case 'ENC_DELETE': db.encuestas = db.encuestas.filter((x) => x.id !== a.id); break;
    case 'ENC_RESPOND': {
      const e = db.encuestas.find((x) => x.id === a.id); if (!e || e.participantes.some((p) => p.sid === s.sesion.user)) break;
      // Anonimato: se guarda quién participó y, por separado, qué se respondió (sin vínculo entre ambos).
      e.participantes.push({ sid: s.sesion.user, fecha: s.hoy });
      e.respuestas.push(a.resp); e.respuestas.sort(() => Math.random() - 0.5);
      addLog(s, `Se registró una respuesta anónima en «${e.titulo}» (${nomCurso(db, e.curso)}).`); break;
    }
    case 'ENC_SIMULAR': { // solo lo usa la pantalla de simulación (copia aislada del estado); no figura en la interfaz real
      const e = db.encuestas.find((x) => x.id === a.id); if (!e) break;
      a.votos.forEach(({ sid, resp }) => { if (!e.participantes.some((p) => p.sid === sid)) { e.participantes.push({ sid, fecha: s.hoy }); e.respuestas.push(resp); } });
      e.respuestas.sort(() => Math.random() - 0.5);
      addLog(s, `[Simulación] ${a.votos.length} estudiantes respondieron «${e.titulo}».`); break;
    }
    case 'EJEC_ADD': s.ejec.unshift({ id: uid('X'), semestre: s.activo, docente: s.sesion.user, fecha: s.hoy, hora: ahora(), ...a.ejec }); if (s.ejec.length > 200) s.ejec.length = 200; break;
    case 'NOTIF_READ': s.notifs.forEach((n) => { if (n.para === s.sesion.user) n.leida = true; }); break;
    case 'RECORDAR': {
      const e = db.encuestas.find((x) => x.id === a.id); if (!e) break;
      const pend = matric(db, e.curso).filter((x) => !e.participantes.some((p) => p.sid === x) && x !== s.sesion.user);
      pend.forEach((x) => s.notifs.push({ sem: s.activo, para: x, txt: `Recordatorio de tu delegado/a: responde la encuesta «${e.titulo}» (${nomCurso(db, e.curso)}) antes del ${fmt(e.cierre)}.`, fecha: fmtF(s.hoy), leida: false }));
      addLog(s, `El/la delegado/a envió un recordatorio a ${pend.length} estudiantes de ${nomCurso(db, e.curso)} («${e.titulo}»).`); break;
    }
    case 'AVISAR': {
      const av = s.avisos[a.index]; if (!av) break; av.enviado = true;
      const dest = matric(db, av.curso).filter((x) => x !== s.sesion.user);
      dest.forEach((x) => s.notifs.push({ sem: s.activo, para: x, txt: `Cambio de fecha en ${nomCurso(db, av.curso)}: «${av.nombre}» pasa del ${fmt(av.de)} al ${fmt(av.a)}.`, fecha: fmtF(s.hoy), leida: false }));
      addLog(s, `El/la delegado/a avisó a ${dest.length} compañeros del cambio de «${av.nombre}».`); break;
    }

    case 'SEM_NEW': {
      s.semestres.push({ id: a.id, nombre: a.nombre, inicio: a.inicio, fin: a.fin, creado: 'Creado manualmente' });
      s.dbs[a.id] = { sem: { inicio: a.inicio, fin: a.fin }, docentes: {}, cursos: [], estudiantes: [], holidays: [], acts: [], seq: 0, encuestas: [], seqE: 0 };
      addLog(s, `Coordinación creó el semestre ${a.id}.`); break;
    }
    case 'SEM_IMPORT': {
      const d = a.datos, nuevo = construirDB(d), id = d.semestre.id, ya = s.semestres.findIndex((x) => x.id === id);
      const info = { id, nombre: d.semestre.nombre, inicio: d.semestre.inicio, fin: d.semestre.fin, creado: 'Importado desde ' + (a.nombre || 'archivo .txt') };
      if (ya >= 0) { nuevo.encuestas = s.dbs[id].encuestas; nuevo.seqE = s.dbs[id].seqE; s.semestres[ya] = info; } else s.semestres.push(info);
      s.dbs[id] = nuevo; if (a.activar) s.activo = id;
      addLog(s, `Coordinación importó el semestre ${id} desde ${a.nombre || 'archivo .txt'} (${nuevo.cursos.length} cursos, ${nuevo.estudiantes.length} estudiantes, ${nuevo.acts.length} actividades).`); break;
    }
    case 'SEM_DELETE': {
      if (a.id === s.activo) break;
      s.semestres = s.semestres.filter((x) => x.id !== a.id); delete s.dbs[a.id]; addLog(s, `Coordinación eliminó el semestre ${a.id}.`); break;
    }
    case 'CURSO_ADD': {
      const c = a.curso; if (db.cursos.some((x) => x.id === c.id)) break;
      db.cursos.push({ ...c, color: ['#7048B6', '#0E8A9A', '#B5651D', '#C2185B', '#607D8B', '#2E7D32'][db.cursos.length % 6], silabo: null });
      addLog(s, `Coordinación registró el curso ${c.corto}.`); break;
    }
    case 'CURSO_DELETE': {
      const c = db.cursos.find((x) => x.id === a.id); if (!c) break;
      db.cursos = db.cursos.filter((x) => x.id !== a.id); db.acts = db.acts.filter((x) => x.curso !== a.id); db.encuestas = db.encuestas.filter((x) => x.curso !== a.id);
      db.estudiantes.forEach((e) => { e.cursos = e.cursos.filter((x) => x !== a.id); e.delegadoDe = (e.delegadoDe || []).filter((x) => x !== a.id); });
      addLog(s, `Coordinación eliminó el curso ${c.corto} con sus actividades y encuestas.`); break;
    }
    case 'SILABO_META': {
      const c = db.cursos.find((x) => x.id === a.curso); if (!c) break;
      if (s.sesion.rol === 'docente' && !c.docentes.includes(s.sesion.user)) break;
      c.silabo = a.meta ? { ...(c.silabo || {}), ...a.meta } : null;
      addLog(s, `${a.quien || 'Se'} ${a.meta ? 'adjuntó' : 'quitó'} el sílabo de ${c.corto}${a.meta ? ` (${a.meta.nombre})` : ''}.`); break;
    }
    case 'SILABO_ACTS': {
      const c = db.cursos.find((x) => x.id === a.curso); if (!c) break;
      if (s.sesion.rol === 'docente' && !c.docentes.includes(s.sesion.user)) break;
      let n = 0;
      a.acts.forEach((x) => {
        if (x.curso !== c.id) return;
        const L = validarLimite(db, { curso: c.id, tipo: x.tipo, nombre: x.nombre });
        if (!L.ok) return;
        db.acts.push({ id: 'A' + (++db.seq), ...x, origen: 'silabo' }); n++;
      });
      c.silabo = { ...(c.silabo || {}), evaluaciones: (c.silabo?.evaluaciones || 0) + n, fuente: a.fuente };
      addLog(s, `Se importaron ${n} evaluaciones del sílabo de ${c.corto} (${a.fuente || 'archivo .txt'}).`); break;
    }
    case 'PLAN_SET': {
      s.plan = { ...a.plan, fuente: a.nombre || 'archivo .txt' };
      addLog(s, `Coordinación cargó el plan de estudios desde ${s.plan.fuente} (${a.plan.ciclos.length} ciclos, ${a.plan.cursos.length} cursos).`); break;
    }
    case 'CURSO_DOCENTES': {
      const c = db.cursos.find((x) => x.id === a.id); if (!c) break;
      c.docentes = [...a.docentes];
      addLog(s, `Coordinación asignó docente(s) a ${c.corto}: ${a.docentes.map((d) => (db.docentes[d] || { nombre: d }).nombre).join(', ') || 'ninguno'}.`); break;
    }
    case 'DOCENTE_ADD': {
      const partes = a.completo.trim().split(/\s+/);
      let id = partes.map((w) => w[0]).join('').toUpperCase().slice(0, 3) || 'D', k = 1; const base = id;
      while (db.docentes[id]) id = base + (++k);
      db.docentes[id] = { nombre: partes.slice(0, 1).concat(partes.length > 2 ? partes.slice(-2, -1) : partes.slice(1, 2)).join(' '), completo: a.completo.trim(), disp: a.disp && a.disp.length ? [...a.disp] : [1, 2, 3, 4, 5] };
      s.ultimoDocente = id; addLog(s, `Coordinación registró al docente ${db.docentes[id].completo}.`); break;
    }
    case 'ESTUDIANTES_ADD': {
      let n = Math.max(0, ...db.estudiantes.map((e) => +(/^E(\d+)$/.exec(e.id) || [0, 0])[1]));
      a.nombres.forEach((nombre) => db.estudiantes.push({ id: 'E' + String(++n).padStart(2, '0'), nombre, cursos: [], delegadoDe: [] }));
      addLog(s, `Coordinación registró ${a.nombres.length} estudiante(s).`); break;
    }
    case 'MATRICULA_SET': {
      const c = db.cursos.find((x) => x.id === a.curso); if (!c) break;
      const sel = new Set(a.estudiantes);
      db.estudiantes.forEach((e) => {
        const esta = e.cursos.includes(a.curso);
        if (sel.has(e.id) && !esta) e.cursos.push(a.curso);
        if (!sel.has(e.id) && esta) { e.cursos = e.cursos.filter((x) => x !== a.curso); e.delegadoDe = (e.delegadoDe || []).filter((x) => x !== a.curso); }
      });
      addLog(s, `Coordinación actualizó la matrícula de ${c.corto}: ${sel.size} estudiantes.`); break;
    }
    default: return state;
  }
  return s;
}
