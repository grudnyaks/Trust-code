import { useMemo, useState } from 'react'
import { Edit3, PackageOpen, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../components/Modal'
import ProductForm from '../components/ProductForm'
import ProductPhoto from '../components/ProductPhoto'
import { deletePhoto } from '../media'
import { useAppState } from '../state'
import type { Product } from '../types'

export default function Shelf() {
  const { state, update } = useAppState()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | undefined>()
  const [deleting, setDeleting] = useState<Product | undefined>()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Все')
  const categories = useMemo(() => ['Все', ...Array.from(new Set(state.products.map(p => p.category).filter(Boolean)))], [state.products])
  const products = useMemo(() => state.products.filter(product => {
    const text = `${product.brand} ${product.name} ${product.comment}`.toLocaleLowerCase('ru')
    return (!query || text.includes(query.toLocaleLowerCase('ru'))) && (category === 'Все' || product.category === category)
  }), [state.products, query, category])

  function edit(product?: Product) { setEditing(product); setFormOpen(true) }

  async function remove() {
    if (!deleting) return
    const used = state.plans.some(plan => plan.items.some(item => item.productId === deleting.id))
    if (used) { toast.error('Средство используется в схеме. Сначала уберите его из сохранённой схемы.'); setDeleting(undefined); return }
    if (deleting.photoKey) await deletePhoto(deleting.photoKey).catch(() => undefined)
    update(current => ({ ...current, products: current.products.filter(product => product.id !== deleting.id) }))
    toast.success('Средство удалено')
    setDeleting(undefined)
  }

  return <div className="page shelf-page page-enter">
    <header className="page-heading"><div><span className="eyebrow">Ваши средства</span><h1>Витрина</h1><p>Только то, что нужно для ясной схемы. Без обязательного INCI и длинных карточек.</p></div><button className="primary-button" onClick={() => edit()}><Plus size={18} /> Добавить средство</button></header>
    <div className="shelf-tools">
      <div className="search-field"><Search size={18} /><input aria-label="Поиск по витрине" value={query} onChange={e => setQuery(e.target.value)} placeholder="Бренд, название или комментарий" /></div>
      <div className="category-scroll" aria-label="Категории средств">{categories.map(item => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div>
    </div>
    <div className="shelf-summary"><span>{products.length} {products.length === 1 ? 'средство' : products.length < 5 ? 'средства' : 'средств'}</span><small>Фотографии и записи хранятся локально</small></div>
    <section className="product-grid">
      {products.map(product => <article className="product-card" key={product.id}>
        <ProductPhoto photoKey={product.photoKey} name={product.name} large />
        <div className="product-card-content"><div className="product-meta"><span>{product.category}</span>{product.demo && <small>Демо</small>}</div><p className="product-brand">{product.brand || 'Мой продукт'}</p><h2>{product.name}</h2><p className="product-comment">{product.comment || 'Комментарий можно добавить при редактировании.'}</p><div className="product-specs"><span>{product.volume || 'Объём не указан'}</span><span>{product.regimen}</span></div><div className="product-card-actions"><button className="text-button" onClick={() => edit(product)}><Edit3 size={16} /> Редактировать</button><button className="icon-button danger-action" onClick={() => setDeleting(product)} aria-label={`Удалить ${product.name}`}><Trash2 size={17} /></button></div></div>
      </article>)}
    </section>
    {!products.length && <div className="empty-state shelf-empty"><PackageOpen size={38} strokeWidth={1.1} /><h2>{state.products.length ? 'Ничего не найдено' : 'Витрина пока пуста'}</h2><p>{state.products.length ? 'Измените запрос или выберите другую категорию.' : 'Добавьте первое средство — понадобится только название.'}</p>{state.products.length ? <button className="text-button" onClick={() => { setQuery(''); setCategory('Все') }}>Сбросить фильтры</button> : <button className="primary-button" onClick={() => edit()}><Plus size={18} /> Добавить средство</button>}</div>}

    <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Редактировать средство' : 'Новое средство'} description="Обязательно только название">
      <ProductForm product={editing} onDone={() => setFormOpen(false)} />
    </Modal>
    <Modal open={Boolean(deleting)} onClose={() => setDeleting(undefined)} title="Удалить средство?" description="Действие нельзя отменить">
      <p className="modal-prose">«{deleting?.name}» исчезнет из витрины. Если средство используется в сохранённой схеме, удаление будет заблокировано.</p>
      <div className="modal-actions split-actions"><button className="text-button" onClick={() => setDeleting(undefined)}>Оставить</button><button className="danger-button" onClick={remove}><Trash2 size={17} /> Удалить</button></div>
    </Modal>
  </div>
}
