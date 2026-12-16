type BrandProps = {
  compact?: boolean
}

export function Brand({ compact = false }: BrandProps) {
  return (
    <a
      className={compact ? 'brand brand--compact' : 'brand'}
      href="#home"
      aria-label={compact ? 'Sweet Lab — The Art of Dessert, home' : undefined}
    >
      <svg className="brand__mark" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <path d="M22 1.5 42.5 22 22 42.5 1.5 22Z" stroke="currentColor" />
        <path d="M22 8c0 8 6 14 14 14-8 0-14 6-14 14 0-8-6-14-14-14 8 0 14-6 14-14Z" stroke="currentColor" />
      </svg>
      {!compact && (
        <span className="brand__wordmark">
          <span>SWEET LAB</span>{' '}
          <small>THE ART OF DESSERT</small>
          <span className="visually-hidden"> (home)</span>
        </span>
      )}
    </a>
  )
}
