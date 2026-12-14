-- =====================================================================
-- Secciones de la rúbrica por ficha (rúbricas técnicas por especialidad).
-- Cada sección puede aplicar a TODAS las fichas (como hasta ahora) o solo a
-- algunas. Un jurado solo ve y califica los proyectos de las fichas donde
-- aplica alguna de sus secciones, y solo las preguntas que aplican a esa ficha.
-- Requiere haber ejecutado antes 2026-10-20_actualizacion_completa.sql.
-- Seguro con los datos actuales: todas las secciones quedan aplicando a todas
-- las fichas (igual que ahora). Se puede volver a ejecutar.
-- =====================================================================

-- {"Técnica Modelado": ["<id ficha>", ...], ...}  (sección ausente o lista vacía = todas)
alter table public.eventos add column if not exists secciones_fichas jsonb not null default '{}'::jsonb;

create or replace function public.seccion_aplica(p_mapa jsonb, p_seccion text, p_ficha uuid)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p_mapa, '{}'::jsonb) -> p_seccion is null
      or jsonb_typeof(p_mapa -> p_seccion) <> 'array'
      or jsonb_array_length(p_mapa -> p_seccion) = 0
      or (p_mapa -> p_seccion) ? p_ficha::text;
$$;
grant execute on function public.seccion_aplica(jsonb, text, uuid) to anon, authenticated;

create or replace function public.registrar_calificacion(
  p_evento uuid, p_proyecto uuid, p_evaluador uuid,
  p_puntajes int[], p_observacion text default null
) returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_ev public.eventos%rowtype;
  v_secs text[];
  v_n int;
  v_asignadas int := 0;
  v_total int := 0;
  v_p int;
  v_ficha uuid;
  v_sec text;
begin
  select * into v_ev from public.eventos where id = p_evento and activo;
  if not found then raise exception 'El evento no está activo'; end if;

  select secciones into v_secs from public.evaluadores where id = p_evaluador and evento_id = p_evento;
  if not found then raise exception 'Evaluador no válido'; end if;

  select p.ficha_id into v_ficha from public.proyectos p join public.fichas f on f.id = p.ficha_id
   where p.id = p_proyecto and f.evento_id = p_evento;
  if v_ficha is null then raise exception 'Proyecto no válido'; end if;

  if not public.jurado_asignado(p_evaluador, p_proyecto) then
    raise exception 'Este proyecto no está asignado a este jurado';
  end if;

  v_n := jsonb_array_length(v_ev.rubrica);
  if coalesce(array_length(p_puntajes, 1), 0) <> v_n then
    raise exception 'La rúbrica cambió: recarga la página';
  end if;

  for i in 1..v_n loop
    v_p := p_puntajes[i];
    v_sec := public.seccion_pregunta(v_ev.rubrica, i - 1, v_ev.secciones);
    if public.seccion_aplica(v_ev.secciones_fichas, v_sec, v_ficha)
       and (v_secs is null or v_sec = any(v_secs)) then
      v_asignadas := v_asignadas + 1;
      if v_p is null then raise exception 'Faltan preguntas por calificar'; end if;
      if v_p < v_ev.escala_min or v_p > v_ev.escala_max then raise exception 'Puntaje fuera de la escala'; end if;
      v_total := v_total + v_p;
    elsif v_p is not null then
      raise exception 'Hay preguntas que no le corresponden a este evaluador';
    end if;
  end loop;

  if v_asignadas = 0 then raise exception 'Este proyecto no corresponde a tu especialidad: no tienes preguntas para evaluarlo'; end if;

  insert into public.calificaciones (evento_id, proyecto_id, evaluador_id, puntajes, total, observacion, updated_at)
  values (p_evento, p_proyecto, p_evaluador, p_puntajes, v_total, p_observacion, now())
  on conflict (proyecto_id, evaluador_id)
  do update set puntajes = excluded.puntajes, total = excluded.total,
                observacion = excluded.observacion, updated_at = now();
  return v_total;
end;
$$;
