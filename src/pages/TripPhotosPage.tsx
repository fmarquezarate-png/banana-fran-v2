import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import type { TripPhoto } from '@/types/database'

// Las fotos son privadas: cada una se ve con un enlace firmado que caduca.
const LINK_SECONDS = 3600

export function TripPhotosPage() {
  const { id: tripId } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [photos, setPhotos] = useState<TripPhoto[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  // Último reintento de cada foto (1 = pedida, sin reintentos). Si el enlace falla se pide
  // otro en el acto, y después como mucho uno cada 10 s: así una foto rota no entra en bucle.
  const askedAt = useRef<Record<string, number>>({})
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!tripId) return
    supabase
      .from('trip_photos')
      .select('*')
      .eq('trip_id', tripId)
      .order('order_index')
      .then(({ data, error }) => {
        if (error) toast.error('Error cargando fotos')
        else setPhotos(data ?? [])
        setLoading(false)
      })
  }, [tripId])

  async function signUrls(paths: string[]) {
    const now = Date.now()
    const pending = paths.filter((p) => now - (askedAt.current[p] ?? 0) > 10_000)
    if (!pending.length) return
    pending.forEach((p) => { askedAt.current[p] = askedAt.current[p] ? now : 1 })
    const { data, error } = await supabase.storage.from('photos').createSignedUrls(pending, LINK_SECONDS)
    if (error) { toast.error('No se han podido cargar las fotos. Revisa la conexión.'); return }
    const signed: Record<string, string> = {}
    data.forEach((d) => { if (d.path && d.signedUrl) signed[d.path] = d.signedUrl })
    setUrls((prev) => ({ ...prev, ...signed }))
  }

  useEffect(() => {
    void signUrls(photos.map((p) => p.file_path).filter((p) => !askedAt.current[p]))
  }, [photos])

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (!files.length || !tripId || !user) return
    setUploading(true)
    let uploaded = 0

    for (const file of files) {
      try {
        const ext = file.name.split('.').pop()
        const path = `${user.id}/${tripId}/${Date.now()}.${ext}`
        const { error: uploadError } = await supabase.storage.from('photos').upload(path, file)
        if (uploadError) {
          if (uploadError.message?.toLowerCase().includes('bucket')) {
            toast.error('El bucket "photos" no existe. Ejecuta la migración 005 en Supabase.')
          } else {
            toast.error(`Error subiendo ${file.name}: ${uploadError.message}`)
          }
          continue
        }

        const { data, error: dbError } = await supabase
          .from('trip_photos')
          .insert({
            trip_id: tripId,
            user_id: user.id,
            file_path: path,
            file_size: file.size,
            order_index: photos.length,
          })
          .select()
          .single()
        if (dbError) throw dbError
        setPhotos((prev) => [...prev, data])
        uploaded++
      } catch (err: unknown) {
        toast.error(`Error subiendo ${file.name}`)
        console.error(err)
      }
    }

    setUploading(false)
    // Cada fallo ya ha mostrado su propio aviso: aquí solo se cuenta lo que se ha subido.
    if (uploaded === files.length) toast.success(uploaded === 1 ? 'Foto subida' : `${uploaded} fotos subidas`)
    else if (uploaded > 0) toast(`Subidas ${uploaded} de ${files.length} fotos`, { icon: '⚠️' })
    if (inputRef.current) inputRef.current.value = ''
  }

  async function handleDelete(photo: TripPhoto) {
    if (!confirm('¿Borrar esta foto? No se puede deshacer.')) return
    // Supabase devuelve { data, error } — no lanza excepciones para errores
    // de query. Comprobamos error explícitamente en cada paso para no dejar
    // el estado local divergiendo del backend.
    const { error: storageErr } = await supabase.storage.from('photos').remove([photo.file_path])
    if (storageErr) { toast.error('Error eliminando la foto'); return }
    const { error: dbErr } = await supabase.from('trip_photos').delete().eq('id', photo.id)
    if (dbErr) { toast.error('Error eliminando la foto'); return }
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
    if (lightbox === photo.file_path) setLightbox(null)
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-6 pb-24 sm:pb-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link to={`/viajes/${tripId}`} className="text-sm text-gray-400 hover:text-egeo">
            ← Viaje
          </Link>
          <h1 className="font-display text-2xl font-bold text-gray-900 mt-1">Fotos</h1>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleUpload}
          />
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="btn-primary text-sm py-2 px-4 disabled:opacity-50"
          >
            {uploading ? 'Subiendo…' : '+ Fotos'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="text-3xl animate-pulse">🍌</span>
        </div>
      ) : photos.length === 0 ? (
        <div className="card p-10 text-center">
          <span className="text-5xl block mb-3">📷</span>
          <p className="font-display font-bold text-gray-800 mb-1">Sin fotos todavía</p>
          <p className="text-gray-400 text-sm mb-4">Sube las fotos de tu viaje.</p>
          <button onClick={() => inputRef.current?.click()} className="btn-primary text-sm">
            Subir fotos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="relative aspect-square overflow-hidden rounded-lg cursor-pointer group"
              onClick={() => setLightbox(photo.file_path)}
            >
              {urls[photo.file_path] ? (
                <img
                  src={urls[photo.file_path]}
                  alt={photo.caption ?? ''}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                  loading="lazy"
                  onError={() => void signUrls([photo.file_path])}
                />
              ) : (
                <div className="w-full h-full bg-gray-100" />
              )}
              <button
                onClick={(e) => { e.stopPropagation(); handleDelete(photo) }}
                aria-label="Borrar foto"
                className="photo-delete absolute top-0 right-0 w-11 h-11 flex items-center justify-center"
              >
                <span className="bg-black/60 text-white rounded-full w-6 h-6 text-xs flex items-center justify-center">
                  ×
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <img
            src={urls[lightbox]}
            alt=""
            onError={() => void signUrls([lightbox])}
            className="max-w-full max-h-full object-contain p-4"
          />
          <button
            className="absolute top-4 right-4 text-white text-2xl"
            onClick={() => setLightbox(null)}
            aria-label="Cerrar lightbox"
          >
            ×
          </button>
        </div>
      )}
    </main>
  )
}
