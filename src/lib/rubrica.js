/** Utilidades para rúbricas con secciones.
 *  La rúbrica puede tener textos sueltos (formato anterior) u objetos { texto, seccion }. */

export const seccionesDe = (evento) => {
  const s = Array.isArray(evento?.secciones) && evento.secciones.length ? evento.secciones : ['General']
  return s
}

export const preguntasDe = (evento) => {
  const secs = seccionesDe(evento)
  return (evento?.rubrica ?? []).map((q) =>
    typeof q === 'string' ? { texto: q, seccion: secs[0] } : { texto: q.texto ?? '', seccion: q.seccion || secs[0] })
}

/** ¿El evaluador califica esta sección? (secciones null/vacío = todas) */
export const leCorresponde = (evaluador, seccion) =>
  !evaluador?.secciones || evaluador.secciones.length === 0 || evaluador.secciones.includes(seccion)

/** ¿La sección aplica a esta ficha? (sin fichas configuradas = aplica a todas) */
export const seccionAplica = (evento, seccion, fichaId) => {
  const lista = evento?.secciones_fichas?.[seccion]
  return !fichaId || !Array.isArray(lista) || lista.length === 0 || lista.includes(fichaId)
}

/** Índices de las preguntas que aplican a una ficha (todas si no se da ficha) */
export const indicesFicha = (evento, fichaId) =>
  preguntasDe(evento).map((q, i) => (seccionAplica(evento, q.seccion, fichaId) ? i : -1)).filter((i) => i >= 0)

/** Índices de las preguntas que le tocan a un evaluador en un proyecto de esa ficha */
export const indicesDe = (evento, evaluador, fichaId = null) =>
  preguntasDe(evento).map((q, i) => (leCorresponde(evaluador, q.seccion) && seccionAplica(evento, q.seccion, fichaId) ? i : -1)).filter((i) => i >= 0)

/** Puntaje máximo de un proyecto de esa ficha */
export const maxFicha = (evento, fichaId) => indicesFicha(evento, fichaId).length * evento.escala_max

/** Secciones que aplican a una ficha */
export const seccionesFicha = (evento, fichaId) => seccionesDe(evento).filter((s) => seccionAplica(evento, s, fichaId))

/** Agrupa las preguntas (con su índice original) por sección, en el orden de las secciones */
export const agruparPorSeccion = (evento, indices = null) => {
  const preguntas = preguntasDe(evento)
  return seccionesDe(evento)
    .map((s) => ({
      seccion: s,
      preguntas: preguntas.map((q, i) => ({ ...q, i })).filter((q) => q.seccion === s && (!indices || indices.includes(q.i))),
    }))
    .filter((g) => g.preguntas.length > 0)
}

export const etiquetaSecciones = (evaluador, evento) => {
  const secs = seccionesDe(evento)
  if (secs.length <= 1 || !evaluador?.secciones?.length || evaluador.secciones.length >= secs.length) return null
  return evaluador.secciones.join(' · ')
}

/** ¿El jurado tiene asignación específica (fichas o proyectos)? */
export const tieneAsignacion = (ev) => (ev?.fichas?.length ?? 0) > 0 || (ev?.proyectos?.length ?? 0) > 0

/** ¿Este proyecto (con su ficha_id) le corresponde al jurado? */
export const asignado = (ev, proyecto) =>
  !tieneAsignacion(ev) || (ev.fichas ?? []).includes(proyecto.ficha_id) || (ev.proyectos ?? []).includes(proyecto.id)
