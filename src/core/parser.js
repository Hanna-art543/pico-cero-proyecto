import { TIPOS, PRM_DEF } from './constants.js';
import { validISO, dow, isWeekend } from './dates.js';

export const PALETA = ['#7048B6','#0E8A9A','#B5651D','#C2185B','#607D8B','#2E7D32','#5D4037','#00897B','#6D4C41','#3949AB','#AD1457','#00796B'];

// Formato: TIPO|campo|campo...  (# = comentario). Devuelve datos + errores por línea.
export function parseTxt(texto){
  const datos={semestre:null, docentes:[], cursos:[], estudiantes:[], feriados:[], actividades:[], programar:null, params:{}}, errores=[], avisos=[];
  const lineas=String(texto||'').replace(/^﻿/,'').split(/\r?\n/);
  const reqCampos={SEMESTRE:5, DOCENTE:4, CURSO:9, ESTUDIANTE:4, FERIADO:3, ACTIVIDAD:6, PROGRAMAR:6, PARAM:3};
  lineas.forEach((raw,i)=>{
    const ln=i+1, l=raw.trim(); if(!l || l.startsWith('#')) return;
    const c=l.split('|').map(x=>x.trim()), T=c[0].toUpperCase();
    const err=m=>errores.push({linea:ln, msg:m, texto:l});
    if(!reqCampos[T]) return err(`tipo de registro desconocido «${c[0]}»`);
    if(c.length<reqCampos[T] && !(T==='CURSO'&&c.length>=7)) return err(`${T} necesita ${reqCampos[T]-1} campos y tiene ${c.length-1}`);
    if(T==='SEMESTRE'){ if(datos.semestre) return err('hay más de un SEMESTRE');
      if(!c[1]) return err('falta el id del semestre');
      if(!validISO(c[3])||!validISO(c[4])) return err('fechas de inicio/fin inválidas (use AAAA-MM-DD)');
      if(c[3]>=c[4]) return err('la fecha de inicio debe ser anterior a la de fin');
      if(dow(c[3])!==1) avisos.push({linea:ln, msg:'el inicio del semestre no es lunes'});
      datos.semestre={id:c[1], nombre:c[2]||c[1], inicio:c[3], fin:c[4]}; }
    else if(T==='DOCENTE'){ if(!c[1]||!c[2]) return err('docente sin id o nombre'); if(datos.docentes.some(d=>d.id===c[1])) return err(`docente duplicado «${c[1]}»`);
      const disp=c[3].split(',').map(Number).filter(n=>n>=1&&n<=5); if(!disp.length) return err('días disponibles inválidos (use 1..5)');
      datos.docentes.push({id:c[1], completo:c[2], nombre:c[2].split(' ').slice(0,1).concat(c[2].split(' ').slice(-2,-1)).join(' '), disp}); }
    else if(T==='CURSO'){ if(!c[1]||!c[2]) return err('curso sin id o nombre'); if(datos.cursos.some(x=>x.id===c[1])) return err(`curso duplicado «${c[1]}»`);
      if(c[4] && c[4]!=='—' && datos.cursos.some(x=>x.codigo===c[4])) return err(`código de curso duplicado «${c[4]}»`);
      const cr=+c[5]; if(isNaN(cr)||cr<0) return err('créditos inválidos');
      datos.cursos.push({id:c[1], nombre:c[2], corto:c[3]||c[1], codigo:c[4]||'—', cr, docentes:(c[6]||'').split(';').map(x=>x.trim()).filter(Boolean), horario:c[7]||'', externo:c[8]==='1', _ln:ln}); }
    else if(T==='ESTUDIANTE'){ if(!c[1]||!c[2]) return err('estudiante sin id o nombre'); if(datos.estudiantes.some(x=>x.id===c[1])) return err(`estudiante duplicado «${c[1]}»`);
      datos.estudiantes.push({id:c[1], nombre:c[2], cursos:c[3].split(';').map(x=>x.trim()).filter(Boolean), delegadoDe:(c[4]||'').split(';').map(x=>x.trim()).filter(Boolean), _ln:ln}); }
    else if(T==='FERIADO'){ if(!validISO(c[1])) return err(`fecha de feriado inválida «${c[1]}»`); if(datos.feriados.some(f=>f.fecha===c[1])) return err('feriado duplicado');
      datos.feriados.push({fecha:c[1], nombre:c[2]||'Feriado', tipo:c[3]||'Nacional'}); }
    else if(T==='ACTIVIDAD'){ const tp=c[3].toLowerCase(), p=+c[5];
      if(!c[1]||!c[2]) return err('actividad sin curso o nombre'); if(!TIPOS[tp]) return err(`tipo «${c[3]}» desconocido`);
      if(!validISO(c[4])) return err(`fecha inválida «${c[4]}»`); if(!(Number.isInteger(p)&&p>=1&&p<=5)) return err('peso fuera de 1–5');
      datos.actividades.push({curso:c[1], nombre:c[2], tipo:tp, fecha:c[4], peso:p, alumnos:c[6]?c[6].split(';').map(x=>x.trim()).filter(Boolean):null, origen:c[7]||'cronograma', _ln:ln}); }
    else if(T==='PROGRAMAR'){ const tp=c[3].toLowerCase(), p=+c[4];
      if(datos.programar) return err('solo se permite un PROGRAMAR por archivo'); if(!TIPOS[tp]) return err(`tipo «${c[3]}» desconocido`);
      if(!(Number.isInteger(p)&&p>=1&&p<=5)) return err('peso fuera de 1–5'); if(!validISO(c[5])) return err(`fecha tentativa inválida «${c[5]}»`);
      datos.programar={curso:c[1], nombre:c[2], tipo:tp, peso:p, d0:c[5], _ln:ln}; }
    else if(T==='PARAM'){ if(!(c[1] in PRM_DEF)) return err(`parámetro desconocido «${c[1]}»`); const v=+c[2]; if(isNaN(v)||v<0) return err('valor de parámetro inválido'); datos.params[c[1]]=v; }
  });
  // validación de referencias cruzadas
  const ids=new Set(datos.cursos.map(x=>x.id)), est=new Set(datos.estudiantes.map(x=>x.id)), docs=new Set(datos.docentes.map(x=>x.id));
  if(!datos.semestre) errores.push({linea:0, msg:'falta la línea SEMESTRE'});
  datos.cursos.forEach(x=>x.docentes.forEach(d=>{ if(!docs.has(d)) errores.push({linea:x._ln, msg:`el curso ${x.id} usa el docente «${d}», que no está declarado`}); }));
  datos.estudiantes.forEach(s=>{ s.cursos.forEach(cu=>{ if(!ids.has(cu)) errores.push({linea:s._ln, msg:`${s.id} está matriculado en «${cu}», que no existe`}); });
    s.delegadoDe.forEach(cu=>{ if(!s.cursos.includes(cu)) errores.push({linea:s._ln, msg:`${s.id} es delegado de «${cu}» pero no está matriculado`}); }); });
  datos.actividades.forEach(a=>{ if(!ids.has(a.curso)) errores.push({linea:a._ln, msg:`actividad de un curso inexistente «${a.curso}»`});
    (a.alumnos||[]).forEach(s=>{ if(!est.has(s)) errores.push({linea:a._ln, msg:`alumno «${s}» no declarado`}); });
    if(datos.semestre && (a.fecha<datos.semestre.inicio||a.fecha>datos.semestre.fin)) errores.push({linea:a._ln, msg:'actividad fuera del semestre'});
    else if(isWeekend(a.fecha)) errores.push({linea:a._ln, msg:'actividad en fin de semana (día bloqueado)'});
    else if(datos.feriados.some(f=>f.fecha===a.fecha)) errores.push({linea:a._ln, msg:'actividad en feriado (día bloqueado)'}); });
  if(datos.programar && !ids.has(datos.programar.curso)) errores.push({linea:datos.programar._ln, msg:`PROGRAMAR usa un curso inexistente «${datos.programar.curso}»`});
  errores.sort((a,b)=>a.linea-b.linea);
  return {ok:!errores.length, errores, avisos, datos};
}
// Construye una base de datos de semestre a partir de los datos leídos
export function construirDB(d){
  let n=0;
  const docentes={}; d.docentes.forEach(x=>docentes[x.id]={nombre:x.nombre, completo:x.completo, disp:[...x.disp]});
  return {sem:{inicio:d.semestre.inicio, fin:d.semestre.fin}, docentes,
    cursos:d.cursos.map((c,i)=>({id:c.id, nombre:c.nombre, corto:c.corto, codigo:c.codigo, cr:c.cr, docentes:[...c.docentes], horario:c.horario, externo:c.externo, color:PALETA[i%PALETA.length], silabo:null})),
    estudiantes:d.estudiantes.map(s=>({id:s.id, nombre:s.nombre, cursos:[...s.cursos], delegadoDe:[...s.delegadoDe]})),
    holidays:d.feriados.map(f=>({...f})),
    acts:d.actividades.map(a=>({id:'A'+(++n), curso:a.curso, nombre:a.nombre, tipo:a.tipo, fecha:a.fecha, peso:a.peso, alumnos:a.alumnos||undefined, origen:a.origen})),
    seq:n, encuestas:[], seqE:0};
}
