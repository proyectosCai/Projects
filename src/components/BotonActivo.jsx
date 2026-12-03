import { useState } from 'react'
import { supabase, mensajeError } from '../lib/supabase'

/** Botón de un clic para activar o desactivar un evento */
export default function BotonActivo({ evento, onCambio, grande = false }) {
  const [guardando, setGuardando] = useState(false)

  const alternar = async () => {
    const nuevo = !evento.activo
    if (!nuevo && !confirm(`¿Desactivar "${evento.nombre}"? Los jurados ya no podrán verlo ni calificar.`)) return
    setGuardando(true)
    const { error } = await supabase.from('eventos').update({ activo: nuevo }).eq('id', evento.id)
    setGuardando(false)
    if (error) return alert(mensajeError(error))
    onCambio?.()
  }

  const base = `inline-flex items-center gap-2 rounded-lg font-semibold shadow-sm transition disabled:opacity-50 ${grande ? 'px-4 py-2.5 text-sm' : 'px-3 py-2 text-sm'}`
  return evento.activo ? (
    <button onClick={alternar} disabled={guardando} className={`${base} bg-red-600 text-white hover:bg-red-700`}>
      ⏸ {guardando ? 'Desactivando…' : 'Desactivar evento'}
    </button>
  ) : (
    <button onClick={alternar} disabled={guardando} className={`${base} bg-sena text-white hover:bg-sena-oscuro`}>
      ▶ {guardando ? 'Activando…' : 'Activar evento'}
    </button>
  )
}
