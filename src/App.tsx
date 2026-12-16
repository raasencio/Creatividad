import { SiteFooter } from './components/layout/SiteFooter'
import { SiteHeader } from './components/navigation/SiteHeader'
import { Hero } from './sections/Hero'
import { Studio } from './sections/Studio'

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Studio />
      </main>
      <SiteFooter />
    </>
  )
}
