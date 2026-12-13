import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  wide?: boolean
}

export default function Modal({ open, onClose, title, description, children, wide = false }: ModalProps) {
  return <Dialog open={open} onOpenChange={value => !value && onClose()}>
    <DialogContent className={`app-modal ${wide ? 'modal-wide' : ''}`} showCloseButton={false}>
      <DialogHeader className="modal-heading">
        <div><DialogTitle>{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</div>
        <button className="icon-button modal-close" onClick={onClose} aria-label="Закрыть"><X size={20} /></button>
      </DialogHeader>
      <div className="modal-body">{children}</div>
    </DialogContent>
  </Dialog>
}
