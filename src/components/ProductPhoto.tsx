import { useEffect, useState } from 'react'
import { PackageOpen } from 'lucide-react'
import { getPhoto } from '../media'

export default function ProductPhoto({ photoKey, name, large = false }: { photoKey?: string; name: string; large?: boolean }) {
  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null)

  useEffect(() => {
    let active = true
    let objectUrl: string | undefined
    if (!photoKey) return
    getPhoto(photoKey).then(blob => {
      if (blob && active) {
        objectUrl = URL.createObjectURL(blob)
        setLoaded({ key: photoKey, url: objectUrl })
      }
    }).catch(error => console.error('Не удалось прочитать фотографию', error))
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [photoKey])

  if (large && !photoKey) return null
  const url = loaded && loaded.key === photoKey ? loaded.url : undefined

  return <div className={`product-photo ${large ? 'product-photo-large' : ''}`}>
    {url ? <img src={url} alt={`Фотография: ${name}`} /> : <PackageOpen aria-hidden="true" size={large ? 36 : 23} strokeWidth={1.2} />}
  </div>
}
