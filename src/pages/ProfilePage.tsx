import { useState } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '@/hooks/useAuth'
import { useProfile } from '@/hooks/useProfile'

const APP_VERSION = '0.44.1'

const CHANGELOG: { v: string; date: string; notes: string[] }[] = [
  { v: '0.44.1', date: 'Dic 2026', notes: [
    'Fix: al subir fotos, el aviso dice cuántas se han subido de verdad (antes salía «Fotos subidas» aunque fallaran)',
  ]},
  { v: '0.44.0', date: 'Dic 2026', notes: [
    'Privacidad: las fotos de los viajes se ven con enlaces que caducan en 1 hora, en lugar de direcciones públicas permanentes',
    'Fix: en el móvil ya se ve el botón de borrar foto, y es más fácil de pulsar',
    'Borrar una foto ahora pide confirmación',
  ]},
  { v: '0.43.0', date: 'Jul 2026', notes: [
    'Tercera ronda: performance de carga inicial + a11y + robustez',
    'Code splitting por ruta: bundle inicial de 1.8MB a 400KB (117KB gzip). Cada página se descarga on-demand',
    'Datos del catálogo se cargan diferidos también — no bloquean el login ni el home',
    'HTML válido: eliminado <button> anidado dentro de <button> en ProfilePage',
    'aria-labels en botones de solo icono (×, ←, ↻, ✕) para accesibilidad',
    'Fix silent bug: TripJournal/Photos delete tragaban errores de Supabase (query rota no lanzaba, estado local divergía del backend)',
    'Fix: eliminar viaje redirige a /viajes en lugar de window.history.back() (que se iba de la app en share links)',
    'Perf: hoisted sort de destinos alfabéticos del render de TesterTab',
    'Perf: lazy loading en imágenes de listas fuera de pantalla',
  ]},
  { v: '0.42.0', date: 'Jul 2026', notes: [
    'Segunda ronda de limpieza: bugs sutiles + rendimiento',
    'Fix crítico: violación de rules-of-hooks en DestinationPage — useFavorites/useRatings/useEffect se llamaban después de un early return',
    'Fix fuga de memoria: listener visibilitychange en useAuth nunca se removía (referencia distinta al añadir/quitar)',
    'ErrorBoundary raíz: pantalla amistosa con recargar en vez de white screen al fallar cualquier componente',
    'Perf: cache de haystack por destino (JSON.stringify + toLowerCase se ejecutaba 5-N veces por dest, ahora una)',
    'Perf: TripDetailPage/groups colapsado a un solo calcScaleMatch por destino (antes hasta 5)',
    'Fix: nuevos viajes aparecen arriba en TripsPage (createTrip los añadía al final)',
    'Coche del quiz: por fin puntúa (era inerte) — usa naturaleza_metropolis como proxy',
    'Temporada: primavera/otoño restringidas a destinos transitorios (4-7) — antes cualquier verano se colaba en primavera',
    'ExplorePage: 30 líneas menos de código, sort alfabético en selector de análisis',
    'TopBar: pestaña activa también en rutas anidadas (/viajes/123 → Viajes)',
    'Facts: normalizador de etiquetas (vuelo/flight, idioma/lang, moneda/currency)',
    'Cleanup: eliminado 232 líneas de código muerto (CategoryRow, DestinationCard, useDestinationRating, lib/storage, getDestinationsByCategory)',
    '0 errores de ESLint (había 11), 0 errores de TypeScript',
  ]},
  { v: '0.41.0', date: 'Jul 2026', notes: [
    'Ronda de limpieza integral del catálogo (250 destinos)',
    'Escalas: 42.7% de valores extremos (era 24%) — zona warning ahora funciona bien',
    'Escalas: recalibradas todas las que no cuadraban con el presupuesto real',
    'plans7: los 15 destinos con "Día 1-2" combinado, ahora con 7 días separados',
    'Fix crash: /destino/* ya no rompe al elegir 3/5/10/14 días en los 143 destinos que solo tenían plans7',
    'Región geográfica: mapping ampliado de 30 a 220+ países — antes se penalizaba -25 pts a los no mapeados',
    'Región geográfica: Oriente Medio ahora encaja bajo "África / Medio Oriente" como dice el quiz',
    'Multitudes (quiz): usa la escala turistico_desconocido + campo warning en vez de category (que siempre es "ok")',
    'Musts: implementados los 5 matchers que faltaban (skiing, winetour, wildlife, family, romantic)',
    'PlacesPage: mapa mundial ahora colorea los 138 países del catálogo (antes solo 40)',
    'Explorar: buscador ahora también busca en musts y platos ("ceviche" → Perú, "safari" → Kenia)',
    'Facts: etiquetas normalizadas en la UI (vuelo/flight/idioma/lang/moneda/currency)',
    'TripsPage: dropdown de países ahora se genera dinámicamente del catálogo',
    'Datos: normalizados 5 nombres de país duplicados (Fiji/Fiyi, Canada/Canadá, etc.)',
  ]},
  { v: '0.33.1', date: 'May 2026', notes: [
    'TravelLoader: tiempos ajustados — navegación 0-2s, quiz 3-6s',
    'Quiz thinking: 20 mensajes de investigación que rotan cada 1.4s ("Analizando el clima…", "Revisando restaurantes…", etc.)',
  ]},
  { v: '0.33.0', date: 'May 2026', notes: [
    'TravelLoader: overlay animado con emojis travel rotando al cambiar de pestaña y al calcular quiz',
    'Wizard "Nuevo viaje": añadida 3ª opción "Ver mapa de destinos" → /explorar, layout en lista vertical',
  ]},
  { v: '0.32.0', date: 'May 2026', notes: [
    'Análisis: muestra score en puntos (0-100) + barra de afinidad de escalas (%) por separado',
    'tripMatcher: curva de penalización no-lineal — dimScore = 1 - (diff/7)^1.5 (más diferenciación entre destinos)',
  ]},
  { v: '0.31.0', date: 'May 2026', notes: [
    'Quiz answers migradas de localStorage a Supabase (columna quiz_answers jsonb en trips)',
    'Migración SQL 006: ALTER TABLE trips ADD COLUMN quiz_answers jsonb',
    'Fallback suave a localStorage para viajes ya existentes',
  ]},
  { v: '0.30.0', date: 'May 2026', notes: [
    'Nueva pestaña Análisis (📊): tabla de todos los destinos con score%, categoría dinámica y razones — filtrable por categoría',
    'Quiz answers guardadas por viaje (quizAnswers_<tripId>) — cada viaje tiene su propio análisis',
    'Todos los destinos neutralizados: match/matchLabel/category sin valor predefinido (score dinámico por quiz)',
    'Nav: renombrada pestaña "Destinos" → "Inicio", añadida "Análisis"',
  ]},
  { v: '0.29.0', date: 'May 2026', notes: [
    'Home rediseñado: 3 opciones de entrada (Cuestionario / Ya sé dónde voy / Ver mapa) + próximos viajes',
    'Nueva página /explorar: mapa mundial de destinos con toggle a vista lista + buscador, sin categorías',
    'Viajes pasados movidos a la pestaña Viajes (fuera del Home)',
    'Wizard: ?mode=quiz y ?mode=direct saltan directamente al modo sin pasar por la pantalla de elección',
  ]},
  { v: '0.28.0', date: 'May 2026', notes: [
    'Batch B5: 7 nuevos destinos — EEUU (Nueva York, Miami, California, Gran Cañón) y México (CDMX, Cancún/Riviera Maya, Oaxaca)',
    'Profile: changelog colapsado por defecto (click para abrir)',
    'Profile: botón ↻ actualizar para forzar recarga a la última versión',
  ]},
  { v: '0.27.2', date: 'May 2026', notes: [
    'Fix build: apóstrofes curvos en destinations-asia.ts (Shanghái) rompían el bundle de producción',
  ]},
  { v: '0.27.0', date: 'May 2026', notes: [
    'Batch B2: 9 nuevos destinos Europa Occidental — Alemania (Munich/Baviera, Berlín, Renania), Suiza (Zermatt, Interlaken, Ginebra), Bélgica (Brujas, Gante, Ardenas)',
    'Total: 18 destinos Europa Occidental en destinations-europe-west.ts',
  ]},
  { v: '0.26.0', date: 'May 2026', notes: [
    'Batch B1: 9 nuevos destinos Europa Occidental — Francia (París, Provenza, Costa Azul), Austria (Viena, Tirol, Salzburgo), Países Bajos (Ámsterdam, Zelanda, Utrecht)',
    'Nuevo fichero destinations-europe-west.ts — sin categorías predefinidas, score dinámico por quiz',
  ]},
  { v: '0.25.0', date: 'May 2026', notes: [
    'Batch B12: 9 nuevos destinos — Túnez (Túnez capital, Djerba, Sur y Sahara), Sudáfrica (Ciudad del Cabo, Kruger, Garden Route), Kenia/Tanzania (Masái Mara, Zanzíbar, Nairobi y Amboseli)',
    'Nuevo fichero destinations-africa.ts. ISO codes Sudáfrica (710), Kenia (404) y Tanzania (834) en el mapa',
    'Kenia, Sudáfrica y Tanzania añadidos a los selectores de países',
  ]},
  { v: '0.24.0', date: 'May 2026', notes: [
    'Batch B10: 6 nuevos destinos — India (Rajastán, Kerala, Goa) y China (Pekín, Shanghái, Yunnan)',
    'Nuevo fichero destinations-asia.ts',
  ]},
  { v: '0.23.0', date: 'May 2026', notes: [
    'Batch B6: 9 nuevos destinos — Colombia (Cartagena, Medellín, Bogotá), Argentina (Buenos Aires, Patagonia, Mendoza), Chile (Santiago, Atacama, Torres del Paine)',
    'Nuevo fichero destinations-americas.ts — sin categorías predefinidas, score dinámico por quiz',
  ]},
  { v: '0.22.0', date: 'May 2026', notes: [
    'Viajes pasados: oculta tabs de matching (Opciones/Tester) — solo muestra "Planificado"',
    'Modal de viaje pasado: campo opcional de días de duración',
    'Mis Lugares: todos los viajes aparecen aunque no tengan destino concreto asignado',
    'Fix: nombres de países con guión bajo (pais_estados_unidos) se muestran correctamente en las listas',
  ]},
  { v: '0.21.0', date: 'May 2026', notes: [
    'Fix crítico: países sin destino específico ahora se pintan en el mapa (bug de normalización de acentos en slug pais_*)',
    'Nuevos países: Chile, China, Túnez en selector de viajes pasados y en el mapa',
  ]},
  { v: '0.20.0', date: 'May 2026', notes: [
    'Zoom y pan en el mapa de Mis Lugares (+/− y arrastre)',
    'Nuevo flujo de alta de viaje: eliges entre "Test de afinidad" o registro directo por país',
    'Modal de viaje pasado mejorado: selector de país → destinos conocidos del país',
    'Viajes combinados: se explica mejor la combinación de 2 destinos en el wizard',
  ]},
  { v: '0.19.0', date: 'May 2026', notes: [
    '5 nuevos destinos: Malta, Menorca, Oporto (👍 Muy bueno) y Chipre, Atenas (👌 Está bien)',
    'Fix crítico: merge de rama main había revertido el quiz y el scoring al formato antiguo',
    'Fix: turistico_desconocido restaurado en todos los destinos tras corrupción del merge',
    'Mapa de países: Malta (🇲🇹) y Chipre (🇨🇾) ahora se pintan correctamente',
    'Total destinos: 35 (30 con scorecard completo + 5 nuevos)',
  ]},
  { v: '0.18.0', date: 'May 2026', notes: [
    'Mapa "Lugares" rediseñado: mapa mundial SVG con países pintados (verde=visitado, amarillo=planificado)',
    'Fix mobile: quiz answers ahora se leen correctamente en cada visita a la página de opciones',
    'Nuevo tab "📊 Ranking": tabla con todos los destinos, % de afinidad y comentario inteligente',
    'Viajes pasados: botón "🕰 Pasado" en mis viajes para registrar aventuras anteriores',
  ]},
  { v: '0.17.0', date: 'May 2026', notes: [
    'Viajes combinados: selecciona 2 destinos en el wizard para crear una ruta de 2 etapas',
    'Wizard: 1ª etapa (azul) y 2ª etapa (verde) — toca dos tarjetas para combinar',
    'Detalle de viaje combinado: cabecera con ambas imágenes y etiquetas de etapa',
    'Costa del Sol: escala de 11 dimensiones completada (todos 44 destinos completos)',
  ]},
  { v: '0.16.0', date: 'May 2026', notes: [
    'Comentarios de categoría en matchmaking: explica en lenguaje natural por qué un destino es Perfect/Bien/Ok/Warning',
    'turistico_desconocido completado en todos los 44 destinos',
  ]},
  { v: '0.15.0', date: 'May 2026', notes: [
    'Fix NaN: turistico_desconocido ya no rompe el scoring en localStorage antiguo',
    'Nueva pestaña "Lugares" con mapa mundi — viajes planificados (amarillo) y completados (verde)',
  ]},
  { v: '0.14.0', date: 'May 2026', notes: [
    'Fix: no negociable ahora fuerza zona Warning aunque otras dimensiones compensen',
    'Zona Warning también si puntuación total < 30 (antes solo por escala)',
    'Zona Warning: muestra "por qué NO os calza" con motivos específicos',
  ]},
  { v: '0.13.0', date: 'Abr 2026', notes: [
    'Quiz reordenado: todas las preguntas primero, todos los sliders al final',
    'Días, viajeros y presupuesto: ahora son inputs numéricos libres (sin opciones pre-definidas)',
    'Nueva dimensión de escala: Turístico ↔ Desconocido (11 dimensiones totales)',
  ]},
  { v: '0.12.0', date: 'Abr 2026', notes: [
    'Fix crítico: slider ya no colapsa la app — eliminado auto-advance en escalas',
    'Tester: valores mostrados como magnitud bidireccional (0-10 desde neutro)',
  ]},
  { v: '0.9.2', date: 'Abr 2026', notes: [
    'Fix: zona Warning activa — scoring ponderado por intensidad, ignora dimensiones neutras',
    'Feature: "No Negociable" en sliders — puntuación binaria estricta',
  ]},
  { v: '0.9.1', date: 'Abr 2026', notes: [
    'Scales añadidas: Vis, Azores, Naxos, Folégandros, Koufonisia',
    '17 de 41 destinos perfilados en las 10 dimensiones',
  ]},
  { v: '0.9.0', date: 'Abr 2026', notes: [
    'Quiz: eliminadas preguntas duplicadas con los sliders (vibe, zone, pace)',
    'Scoring: temporada ahora cruza mes real vs escala invierno_verano del destino',
    'Quiz más fluido: 20 preguntas → 17 (sin solapamientos)',
  ]},
  { v: '0.8.1', date: 'Abr 2026', notes: [
    'Scales añadidas: Milos, Amorgos, Léucade, Albania Riviera, Kotor, Ksamil, Estambul, Sicilia, Madeira',
    'Motor de matching: 12 destinos con perfilado completo en las 10 dimensiones',
  ]},
  { v: '0.8.0', date: 'Abr 2026', notes: [
    'Motor de matching rediseñado: 10 dimensiones dinámicas (playa↔ciudad, relax↔fiesta, lowcost↔lujo…)',
    'Quiz: 10 preguntas de escala 1-10 con emojis y barra de progreso visual',
    'Categorías (Perfect/Good/Ok/Warning) calculadas en tiempo real vs perfil del usuario',
    'Cotizador de precios reales en viajes planificados (localStorage)',
    'Botón "Planificar este viaje" desde ficha de destino y desde comparación',
    'Highlands de Escocia: nuevo destino con planes 3/5/7/10/14 días',
  ]},
  { v: '0.7.1', date: 'Abr 2026', notes: [
    'Imprescindibles ampliados: 12 opciones (gastronomía, arte, deportes acuáticos, fotografía, compras, wellness)',
    '5 destinos nuevos: Madeira, Eslovenia, Puglia, Estambul, Sicilia',
    'Scoring actualizado con keywords para los nuevos imprescindibles',
  ]},
  { v: '0.7.0', date: 'Abr 2026', notes: [
    'Cuestionario ampliado: 13 preguntas (región, zona, ritmo, alojamiento, estaciones completas)',
    'Scoring más preciso: región geográfica filtra fuerte (±25pts), zona de entorno (±12pts)',
    'Viaje: itinerario del destino integrado directamente en la ficha del viaje',
    'Viaje: calculadora de presupuesto integrada con selector de nivel (mochilero/medio/confort/lujo)',
    'Viaje: cabecera con imagen del destino elegido',
    'Fotos: mejor mensaje de error si el bucket no existe en Supabase',
    'Storage: migración SQL 005 para crear buckets photos y documents con RLS',
  ]},
  { v: '0.6.2', date: 'Abr 2026', notes: [
    'Wizard: hay que elegir explícitamente un destino (sin auto-selección)',
    'Fechas: la vuelta se calcula automáticamente según los días del programa elegido',
    'Fechas: badge con el número de días del programa junto a los inputs',
    'Fechas: confirmación verde cuando las fechas coinciden con el programa',
    'Fix build: error de sintaxis en HomePage que impedía el deploy en Netlify',
  ]},
  { v: '0.6.1', date: 'Abr 2026', notes: [
    'Cursor solo visible cuando hay algo clickeable (pointer sobre links/botones)',
    'Zona Warning restaurada: letras en rojo/amarillo, tarjetas con franja policial amarillo/negro',
    'Fondo de Zona Warning con rayas diagonales en toda la pantalla',
    'Home oculta destinos hasta completar el cuestionario',
    'Fix CTA del quiz: ahora lleva correctamente a /viajes/nuevo',
    '5 destinos nuevos: Lisboa, Budapest, Azores, Praga, Marrakech',
  ]},
  { v: '0.6.0', date: 'Abr 2026', notes: [
    'PWA instalable desde Safari y Chrome (manifest + meta tags)',
    'Fix login en PWA: sesión se sincroniza al volver desde el browser',
    'Saludo usa el nombre real del perfil en lugar del email',
    'Home muestra CTA del quiz si aún no se ha hecho',
    'Comparar: hasta 5 destinos en paralelo (antes solo 2)',
    'Nuevo tab Consolidado: presupuesto combinado por destino con nivel independiente',
    'Wizard: destinos seleccionables, itinerario según días, aviso de fechas no coincidentes',
    'Trip creation: tabla recreada sin FK a profiles (fix definitivo)',
  ]},
  { v: '0.5.0', date: 'Abr 2026', notes: [
    'Fix creación de viaje: función SQL ensure_own_profile con SECURITY DEFINER',
    'Pestaña del navegador renombrada a "The Vacation Planner" con icono ✈️',
    'Changelog expandible al hacer click en la versión',
    'Mejoras en mensajes de error del registro',
  ]},
  { v: '0.4.0', date: 'Abr 2026', notes: [
    'Registro con contraseña (nueva pestaña en login)',
    'Número de viajeros por proyecto',
    'Subida de documentos/QRs dentro del viaje',
    'Cambio de contraseña desde el perfil',
  ]},
  { v: '0.3.0', date: 'Abr 2026', notes: [
    'Asistente de nuevo viaje: encuesta de 9 preguntas + ranking de destinos',
    'Corrección crítica del inicio de sesión (magic link y contraseña)',
  ]},
  { v: '0.2.0', date: 'Abr 2026', notes: [
    'Mapa interactivo con todos los destinos',
    'Comparar destinos en paralelo',
    'Favoritos y valoraciones con estrellas',
    'Filtros, ordenación y ajuste de precios personalizado',
  ]},
  { v: '0.1.0', date: 'Abr 2026', notes: [
    'Lanzamiento inicial: catálogo de 30 destinos',
    'Zona Warning con tema visual propio',
    'Login con magic link',
  ]},
]

export function ProfilePage() {
  const { user, signOut, updatePassword } = useAuth()
  const { profile, loading, updateProfile } = useProfile(user?.id)

  const [name, setName] = useState('')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  const [changelogOpen, setChangelogOpen] = useState(false)
  const [changingPwd, setChangingPwd] = useState(false)
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [savingPwd, setSavingPwd] = useState(false)

  function startEdit() {
    setName(profile?.full_name ?? '')
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
    setName('')
  }

  async function handleSave() {
    if (!name.trim()) return
    setSaving(true)
    try {
      await updateProfile({ full_name: name.trim() })
      toast.success('Perfil actualizado')
      setEditing(false)
    } catch {
      toast.error('Error guardando el perfil')
    } finally {
      setSaving(false)
    }
  }

  function cancelPwd() {
    setChangingPwd(false)
    setNewPwd('')
    setConfirmPwd('')
  }

  async function handlePasswordSave() {
    if (newPwd.length < 6) { toast.error('Mínimo 6 caracteres'); return }
    if (newPwd !== confirmPwd) { toast.error('Las contraseñas no coinciden'); return }
    setSavingPwd(true)
    try {
      await updatePassword(newPwd)
      toast.success('Contraseña actualizada')
      cancelPwd()
    } catch (err: unknown) {
      const msg = (err as Error).message?.toLowerCase() ?? ''
      if (msg.includes('same password')) {
        toast.error('La nueva contraseña es igual a la actual')
      } else {
        toast.error('Error al cambiar la contraseña')
      }
    } finally {
      setSavingPwd(false)
    }
  }

  async function handleSignOut() {
    try {
      await signOut()
    } catch {
      toast.error('Error cerrando sesión')
    }
  }

  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Viajero'
  const initials = displayName
    .split(' ')
    .map((w: string) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <main className="max-w-lg mx-auto px-4 py-6 pb-24 sm:pb-8">
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-6">Perfil</h1>

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="text-3xl animate-pulse">🍌</span>
        </div>
      ) : (
        <div className="space-y-4">

          {/* Avatar + nombre */}
          <div className="card p-6 flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-egeo flex items-center justify-center
                            text-white font-display font-bold text-xl flex-shrink-0">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-lg text-gray-900 truncate">
                {displayName}
              </p>
              <p className="text-sm text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>

          {/* Nombre editable */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-800">Nombre</h2>
              {!editing && (
                <button onClick={startEdit} className="text-sm text-egeo hover:underline">
                  Editar
                </button>
              )}
            </div>

            {editing ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tu nombre"
                  autoFocus
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm
                             focus:outline-none focus:ring-2 focus:ring-egeo/50 focus:border-egeo"
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    disabled={saving || !name.trim()}
                    className="btn-primary text-sm py-2 px-4 disabled:opacity-50"
                  >
                    {saving ? 'Guardando…' : 'Guardar'}
                  </button>
                  <button onClick={cancelEdit} className="btn-secondary text-sm py-2 px-4">
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-gray-600 text-sm">
                {profile?.full_name ?? (
                  <span className="text-gray-400 italic">Sin nombre configurado</span>
                )}
              </p>
            )}
          </div>

          {/* Contraseña */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-800">Contraseña</h2>
              {!changingPwd && (
                <button onClick={() => setChangingPwd(true)} className="text-sm text-egeo hover:underline">
                  Cambiar
                </button>
              )}
            </div>

            {changingPwd ? (
              <div className="space-y-3">
                <input
                  type="password"
                  value={newPwd}
                  onChange={e => setNewPwd(e.target.value)}
                  placeholder="Nueva contraseña (mín. 6 caracteres)"
                  autoFocus
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm
                             focus:outline-none focus:ring-2 focus:ring-egeo/50 focus:border-egeo"
                />
                <input
                  type="password"
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm
                             focus:outline-none focus:ring-2 focus:ring-egeo/50 focus:border-egeo"
                />
                <div className="flex gap-2">
                  <button
                    onClick={handlePasswordSave}
                    disabled={savingPwd || !newPwd || !confirmPwd}
                    className="btn-primary text-sm py-2 px-4 disabled:opacity-50"
                  >
                    {savingPwd ? 'Guardando…' : 'Guardar'}
                  </button>
                  <button onClick={cancelPwd} className="btn-secondary text-sm py-2 px-4">
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-gray-400 text-sm">••••••••</p>
            )}
          </div>

          {/* Info de cuenta */}
          <div className="card p-5 space-y-3">
            <h2 className="font-semibold text-gray-800">Cuenta</h2>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Email</span>
              <span className="text-gray-700 font-mono text-xs">{user?.email}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Miembro desde</span>
              <span className="text-gray-700">
                {profile?.created_at
                  ? new Date(profile.created_at).toLocaleDateString('es-ES', {
                      month: 'long',
                      year: 'numeric',
                    })
                  : '—'}
              </span>
            </div>
          </div>

          {/* Cerrar sesión */}
          <button
            onClick={handleSignOut}
            className="w-full text-sm text-gray-400 hover:text-red-500 transition-colors py-3"
          >
            Cerrar sesión
          </button>

          {/* Versión y changelog */}
          <div className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setChangelogOpen(o => !o)}
                className="flex items-center gap-2 min-w-0 flex-1 text-left"
              >
                <h2 className="font-semibold text-gray-800 truncate">The Vacation Planner</h2>
                <span className="text-gray-400 text-xs flex-shrink-0">{changelogOpen ? '▲' : '▼'}</span>
              </button>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => window.location.reload()}
                  className="text-xs bg-gray-100 hover:bg-egeo/10 text-gray-500 hover:text-egeo px-2 py-0.5 rounded-full transition-colors"
                  title="Recargar para obtener la última versión"
                >
                  ↻ actualizar
                </button>
                <span className="text-xs bg-egeo/10 text-egeo font-semibold px-2 py-0.5 rounded-full">
                  v{APP_VERSION}
                </span>
              </div>
            </div>

            {changelogOpen && (
              <div className="mt-4 space-y-4">
                {CHANGELOG.map((entry, i) => (
                  <div key={entry.v} className="border-l-2 border-gray-100 pl-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-bold ${i === 0 ? 'text-egeo' : 'text-gray-700'}`}>
                        v{entry.v}
                      </span>
                      <span className="text-xs text-gray-400">{entry.date}</span>
                      {i === 0 && (
                        <span className="text-xs bg-egeo/10 text-egeo px-1.5 py-0.5 rounded-full font-semibold">
                          Actual
                        </span>
                      )}
                    </div>
                    <ul className="space-y-0.5">
                      {entry.notes.map((note, j) => (
                        <li key={j} className="text-xs text-gray-500 flex items-start gap-1">
                          <span className="text-gray-300 flex-shrink-0">·</span>
                          {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}
    </main>
  )
}
