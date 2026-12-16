import { HeroScene } from '../components/three/HeroScene'

export function Hero() {
  return (
    <section className="hero" id="home" aria-labelledby="hero-title" tabIndex={-1}>
      <div className="hero__atmosphere" aria-hidden="true" />
      <div className="hero__inner">
        <div className="hero__copy">
          <p className="eyebrow hero__eyebrow"><span aria-hidden="true" /> Experimental pastry studio</p>
          <h1 id="hero-title">
            <span>IMAGINATION</span>{' '}
            <span>TASTES</span>{' '}
            <em>DIFFERENT.</em>
          </h1>
          <p className="hero__intro">Where pastry becomes art and creativity becomes flavor.</p>
          <div className="hero__actions">
            <div className="hero__creator">
              <button className="button button--filled" type="button" disabled aria-describedby="creator-status">
                Create your dessert
              </button>
              <small id="creator-status">Coming in a future phase</small>
            </div>
            <a className="button button--text" href="#our-process">
              Explore our world <span className="button__arrow" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
      <HeroScene />
      <a className="hero__discover eyebrow" href="#our-process">
        Scroll to discover <span className="button__arrow" aria-hidden="true" />
      </a>
      <div className="hero__opening" aria-hidden="true">
        <span>SWEET LAB</span>
        <small>THE ART OF DESSERT</small>
      </div>
    </section>
  )
}
