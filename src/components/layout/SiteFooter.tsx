import { destinations } from '../navigation/destinations'
import { Brand } from './Brand'

export function SiteFooter() {
  return (
    <footer className="site-footer" aria-label="Site footer">
      <div className="site-footer__inner">
        <div className="site-footer__identity">
          <Brand compact />
          <div>
            <p className="site-footer__name">SWEET LAB</p>
            <p className="eyebrow">The Art of Dessert</p>
          </div>
        </div>
        <p className="site-footer__description">
          A fictional pastry studio exploring the creative possibilities of dessert.
        </p>
        <nav className="site-footer__nav" aria-label="Footer navigation">
          {destinations.map(({ label, href }) => href && <a key={label} href={href}>{label}</a>)}
        </nav>
        <div className="site-footer__credits">
          <span>Creative direction &amp; web design by Sweet Lab</span>
          <span>© {new Date().getFullYear()} Sweet Lab. All rights reserved.</span>
        </div>
      </div>
    </footer>
  )
}
