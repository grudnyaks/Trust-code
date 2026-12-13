import { useEffect, useState } from 'react'
import { getPhoto } from '../media'

function StoredPhotoImage({ photoKey, className, alt }: { photoKey: string; className: string; alt: string }) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    let active = true
    let objectUrl = ''
    void getPhoto(photoKey).then(blob => {
      if (!active || !blob) return
      objectUrl = URL.createObjectURL(blob)
      setUrl(objectUrl)
    }).catch(() => undefined)
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [photoKey])

  return url ? <img className={className} src={url} alt={alt} /> : null
}

export function StoredPhoto({ photoKey, className = '', alt = 'Фотография' }: { photoKey?: string; className?: string; alt?: string }) {
  return photoKey ? <StoredPhotoImage key={photoKey} photoKey={photoKey} className={className} alt={alt} /> : null
}

export function CabinetPhoto({ photoKey, className = '' }: { photoKey?: string; className?: string }) {
  return <StoredPhoto photoKey={photoKey} className={className} alt="Фотография кабинета" />
}
