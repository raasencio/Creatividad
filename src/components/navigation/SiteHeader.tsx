import { useRef, useState } from 'react'
import { Brand } from '../layout/Brand'
import { destinations } from './destinations'

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen && menuButton.current?.getClientRects().length) {
          setMenuOpen(false)
          menuButton.current.focus()
        }
      }}
    >
      <div className="site-header__inner">
        <Brand />
        <button
          type="button"
          className="menu-toggle"
          ref={menuButton}
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? 'Close' : 'Menu'}
          <span className="menu-toggle__icon" aria-hidden="true" />
        </button>
        <nav
          className="site-nav"
          id="site-navigation"
          aria-label="Main navigation"
          data-open={menuOpen}
        >
          <ul className="site-nav__links">
            {destinations.map(({ label, href }) => (
              <li key={label}>
                {href ? (
                  <a href={href} onClick={() => setMenuOpen(false)}>{label}</a>
                ) : (
                  <span className="site-nav__future" title="Coming in a future phase">
                    {label}<span className="visually-hidden"> (coming later)</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
          <button className="button button--nav" type="button" disabled>
            Creator <span>· Coming later</span>
          </button>
        </nav>
      </div>
    </header>
  )
}
