import { useEffect, useRef, useState, type DragEvent } from 'react'
import { validateImage } from '../../utils/locationValidation'
import { fieldErrorId } from '../../utils/formField'
import { Icon } from '../ui/Icon'

export type ImageFieldProps = {
  // The saved image (edit), null when there is none
  currentUrl: string | null
  // A newly chosen file, not uploaded yet
  file: File | null
  onFileChange: (file: File | null) => void
  // Edit only: the saved image is to be removed on save
  removed: boolean
  onRemovedChange: (removed: boolean) => void
  error?: string
  onError: (message: string | undefined) => void
}

// The location photo: pick or drop a file and see it before saving. Uploaded after the location
// itself is saved, as a separate request (see LocationForm).
export function ImageField({ currentUrl, file, onFileChange, removed, onRemovedChange, error, onError }: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const preview = usePreviewUrl()
  const shown = (file && preview.url) || (removed ? null : currentUrl)

  const choose = (chosen: File | undefined) => {
    if (!chosen) return
    const message = validateImage(chosen)
    onError(message)
    if (message) return
    preview.show(chosen)
    onFileChange(chosen)
  }
  const clear = () => {
    preview.show(null)
    onFileChange(null)
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    choose(event.dataTransfer.files[0])
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`relative grid h-56 place-items-center overflow-hidden rounded-3xl bg-white ring-1 ring-inset transition ${
          dragging ? 'ring-2 ring-brand-500' : error ? 'ring-red-400' : 'ring-ink/15'
        }`}
      >
        {shown ? (
          <img src={shown} alt="Izabrana slika lokacije" className="size-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-center text-muted">
            <Icon name="image" size={36} className="text-brand-300" />
            <p>Prevucite sliku ovde ili je izaberite</p>
            <p className="text-sm">JPEG, PNG ili WebP, do 10 MB</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 font-bold text-ink ring-1 ring-ink/15 ring-inset hover:bg-brand-50"
        >
          <Icon name="image" size={18} />
          {shown ? 'Promeni sliku' : 'Izaberi sliku'}
        </button>
        {file && (
          <button
            type="button"
            onClick={clear}
            className="min-h-11 rounded-full px-4 font-semibold text-muted hover:bg-brand-50 hover:text-ink"
          >
            Poništi izbor
          </button>
        )}
        {!file && currentUrl && (
          <button
            type="button"
            onClick={() => onRemovedChange(!removed)}
            className="min-h-11 rounded-full px-4 font-semibold text-red-700 hover:bg-red-50"
          >
            {removed ? 'Ipak zadrži sliku' : 'Ukloni sliku'}
          </button>
        )}
      </div>
      {removed && !file && <p className="text-sm text-muted">Slika će biti uklonjena kada sačuvate izmene.</p>}

      <input
        ref={inputRef}
        id="image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Slika lokacije"
        aria-describedby={error ? fieldErrorId('image') : undefined}
        onChange={(event) => {
          choose(event.target.files?.[0])
          // The same file can be picked again after Poništi izbor
          event.target.value = ''
        }}
        className="sr-only"
      />
    </div>
  )
}

// A temporary URL that shows a picked file before upload. Made when the file is picked (an event,
// not an effect) and freed when another one replaces it or the form goes away.
function usePreviewUrl() {
  const [url, setUrl] = useState<string | null>(null)
  const urlRef = useRef<string | null>(null)

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    },
    [],
  )

  const show = (file: File | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = file ? URL.createObjectURL(file) : null
    setUrl(urlRef.current)
  }
  return { url, show }
}
