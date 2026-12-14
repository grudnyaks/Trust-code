interface BrandMarkProps {
  size?: number
  animated?: boolean
  className?: string
  decorative?: boolean
}

export function BrandMark({ size = 48, animated = false, className = '', decorative = true }: BrandMarkProps) {
  return <svg
    className={`trust-mark ${animated ? 'trust-mark-animated' : ''} ${className}`.trim()}
    width={size}
    height={size}
    viewBox="0 0 128 128"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : 'Эмблема «Кода доверия»'}
    aria-hidden={decorative ? true : undefined}
  >
    <circle className="trust-mark-orbit" cx="64" cy="64" r="49" stroke="currentColor" strokeWidth="2.2" />
    <path className="trust-mark-piece trust-mark-piece-a" d="M78 40C70 34 60 32 51 35C38 39 30 50 31 63C32 77 44 87 58 87C63 87 68 85 72 82L65 74C62 76 59 77 55 76C47 75 41 69 40 61C39 52 45 45 54 42C61 40 68 43 73 47L78 40Z" fill="currentColor" />
    <path className="trust-mark-piece trust-mark-piece-b" d="M50 88C58 94 68 96 77 93C90 89 98 78 97 65C96 51 84 41 70 41C65 41 60 43 56 46L63 54C66 52 69 51 73 52C81 53 87 59 88 67C89 76 83 83 74 86C67 88 60 85 55 81L50 88Z" fill="currentColor" />
    <circle className="trust-mark-dot" cx="64" cy="64" r="5.5" fill="currentColor" />
  </svg>
}
