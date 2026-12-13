import { useState, type FormEvent } from 'react'
import { Check, ImagePlus } from 'lucide-react'
import { savePhoto } from '../media'
import { uid, useAppState } from '../state'
import type { Product } from '../types'

export default function ProductForm({ product, onDone }: { product?: Product; onDone: () => void }) {
  const { update } = useAppState()
  const [brand, setBrand] = useState(product?.brand || '')
  const [name, setName] = useState(product?.name || '')
  const [category, setCategory] = useState(product?.category || 'Очищение')
  const [volume, setVolume] = useState(product?.volume || '')
  const [portion, setPortion] = useState(product?.portion || '')
  const [regimen, setRegimen] = useState(product?.regimen || 'Утро и вечер')
  const [comment, setComment] = useState(product?.comment || '')
  const [price, setPrice] = useState(product?.price || '')
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function choosePhoto(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Выберите файл изображения.'); return }
    if (file.size > 5 * 1024 * 1024) { setError('Фотография должна быть меньше 5 МБ.'); return }
    if (preview) URL.revokeObjectURL(preview)
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
    setError('')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) { setError('Укажите название средства.'); return }
    setBusy(true)
    const id = product?.id || uid('product')
    try {
      if (photo) await savePhoto(id, photo)
      const next: Product = { id, brand: brand.trim(), name: name.trim(), category, volume: volume.trim(), portion: portion.trim(), regimen, comment: comment.trim(), price: price.trim(), photoKey: photo ? id : product?.photoKey, createdAt: product?.createdAt || new Date().toISOString() }
      update(current => ({ ...current, products: product ? current.products.map(item => item.id === product.id ? next : item) : [...current.products, next] }))
      onDone()
    } catch { setError('Не удалось сохранить фотографию. Попробуйте другое изображение.') }
    finally { setBusy(false) }
  }

  return <form className="form-stack" onSubmit={submit}>
    <div className="photo-upload">
      <label htmlFor="product-photo" className="photo-upload-label">
        {preview ? <img src={preview} alt="Предпросмотр нового средства" /> : <><ImagePlus size={28} strokeWidth={1.3} /><span>{photo ? 'Заменить фотографию' : 'Добавить фотографию'}</span><small>До 5 МБ · сохраняется на устройстве</small></>}
      </label>
      <input id="product-photo" type="file" accept="image/*" onChange={e => choosePhoto(e.target.files?.[0])} />
    </div>
    <div className="form-grid two-columns"><div className="field"><label htmlFor="product-brand">Бренд</label><input id="product-brand" className="text-input" value={brand} onChange={e => setBrand(e.target.value)} maxLength={100} placeholder="Название бренда" /></div><div className="field"><label htmlFor="product-category">Категория</label><select id="product-category" className="text-input" value={category} onChange={e => setCategory(e.target.value)}>{['Очищение', 'Тоник / тонер', 'Пилинг', 'Сыворотка', 'Крем', 'Маска', 'Крем для век', 'SPF', 'Уход за телом', 'Другое'].map(item => <option key={item}>{item}</option>)}</select></div></div>
    <div className="field"><label htmlFor="product-name">Название · обязательно</label><input id="product-name" className="text-input" value={name} onChange={e => { setName(e.target.value); setError('') }} maxLength={140} placeholder="Как вы называете это средство в работе" /></div>
    <div className="form-grid two-columns"><div className="field"><label htmlFor="product-volume">Объём</label><input id="product-volume" className="text-input" value={volume} onChange={e => setVolume(e.target.value)} maxLength={40} placeholder="Например, 50 мл" /></div><div className="field"><label htmlFor="product-portion">Порция</label><input id="product-portion" className="text-input" value={portion} onChange={e => setPortion(e.target.value)} maxLength={60} placeholder="Горошина, 2 капли…" /></div></div>
    <div className="field"><label htmlFor="product-regimen">Режим использования</label><select id="product-regimen" className="text-input" value={regimen} onChange={e => setRegimen(e.target.value)}>{['Утро', 'Вечер', 'Утро и вечер', '1 раз в неделю', 'По согласованной схеме'].map(item => <option key={item}>{item}</option>)}</select></div>
    <div className="field"><label htmlFor="product-comment">Краткий комментарий</label><textarea id="product-comment" className="text-input textarea" value={comment} onChange={e => setComment(e.target.value)} maxLength={300} placeholder="Что важно клиенту при использовании" /></div>
    <div className="field"><label htmlFor="product-price">Цена для клиента · необязательно</label><input id="product-price" className="text-input" value={price} onChange={e => setPrice(e.target.value)} maxLength={50} placeholder="Например, 4 800 ₽" /></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Сохраняем…' : product ? 'Сохранить изменения' : 'Добавить в витрину'} <Check size={18} /></button>
  </form>
}
