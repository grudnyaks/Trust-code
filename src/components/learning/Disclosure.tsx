import { Children, useState, type ReactNode } from 'react'

interface DisclosureProps {
  className?: string
  children: ReactNode
  initialOpen?: boolean
  forceOpen?: boolean
}

export function Disclosure({ className, children, initialOpen = false, forceOpen = false }: DisclosureProps) {
  const [userOpen, setUserOpen] = useState(initialOpen)
  const open = forceOpen || userOpen
  const [summary, ...content] = Children.toArray(children)
  return <details className={className} open={open} onToggle={event => setUserOpen(event.currentTarget.open)}>
    {summary}
    {content}
  </details>
}
