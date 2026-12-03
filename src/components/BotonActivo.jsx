import { useState } from 'react'
import { supabase, mensajeError } from '../lib/supabase'

const CAMPOS = {
  activo: {
    on: { texto: '⏸ Desactivar evento', cargando: 'Desactivando…', clase: 'bg-red-600 text-white hover:bg-red-700' },
    off: { texto: '▶ Activar evento', cargando: 'Activando…', clase: 'bg-sena text-white hover:bg-sena-oscuro' },
    confirmar: (e) => `¿Desactivar "${e.nombre}"? Los jurados ya no podrán verlo ni calificar.`,
  },
  resultados_publicos: {
    on: { texto: '🙈 Desactivar vista de evaluaciones', cargando: 'Desactivando…', clase: 'bg-amber-600 text-white hover:bg-amber-700' },
    off: { texto: '🏆 Activar vista de evaluaciones', cargando: 'Activando…', clase: 'border border-amber-500 bg-white text-amber-700 hover:bg-amber-50' },
    confirmar: (e) => `¿Desactivar la vista de evaluaciones de "${e.nombre}"? Los resultados dejarán de verse en la página Resultados.`,
  },
}

/** Botón de un clic para activar/desactivar un evento o publicar/ocultar sus resultados */
export default function BotonActivo({ evento, campo = 'activo', onCambio, grande = false }) {
  const [guardando, setGuardando] = useState(false)
  const cfg = CAMPOS[campo]
  const encendido = !!evento[campo]
  const estado = encendido ? cfg.on : cfg.off

  const alternar = async () => {
    if (encendido && !confirm(cfg.confirmar(evento))) return
    setGuardando(true)
    const { error } = await supabase.from('eventos').update({ [campo]: !encendido }).eq('id', evento.id)
    setGuardando(false)
    if (error) return alert(mensajeError(error))
    onCambio?.()
  }

  return (
    <button onClick={alternar} disabled={guardando}
      className={`inline-flex items-center gap-2 rounded-lg font-semibold shadow-sm transition disabled:opacity-50 ${grande ? 'px-4 py-2.5' : 'px-3 py-2'} text-sm ${estado.clase}`}>
      {guardando ? estado.cargando : estado.texto}
    </button>
  )
}
