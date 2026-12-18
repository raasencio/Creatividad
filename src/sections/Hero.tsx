import { useCallback, useRef, useState } from 'react'
import { HeroScene } from '../components/three/HeroScene'
import { CinematicChapters, FilmProgress } from '../features/cinematic/CinematicChapters'
import { chapters } from '../features/cinematic/timeline'
import type { FilmInput, IngredientId } from '../features/cinematic/timeline'
import { useFilmScroll } from '../features/cinematic/useFilmScroll'
import { useMedia } from '../features/cinematic/useMedia'

export function Hero() {
  const film = useRef<HTMLElement>(null)
  const input = useRef<FilmInput>({ progress: 0, focus: null, yaw: 0, pitch: 0, hoverX: 0, hoverY: 0 })
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const updateInput = useCallback((changes: Partial<FilmInput>) => {
    Object.assign(input.current, changes)
    input.current.invalidate?.()
  }, [])
  const [inspected, setInspected] = useState<IngredientId | null>(null)
  const onResume = useCallback(() => {
    input.current.focus = null
    input.current.invalidate?.()
    setInspected(null)
  }, [])
  const { chapter, narrated, resetFocusAnchor } = useFilmScroll(film, input, reduced, onResume)
  const selectIngredient = useCallback((ingredient: IngredientId) => {
    if (input.current.progress < chapters[2].start || input.current.progress >= chapters[3].start) return
    resetFocusAnchor()
    input.current.focus = ingredient
    input.current.invalidate?.()
    setInspected(ingredient)
  }, [resetFocusAnchor])

  return (
    <section className="hero film" ref={film} aria-labelledby="hero-title">
      <div className="film__stage" data-scene={chapters[chapter].id}>
        <div className="hero__atmosphere" aria-hidden="true" />
        <HeroScene input={input} chapter={chapters[chapter].id} reduced={reduced} onInspect={selectIngredient} onResume={onResume} updateInput={updateInput} />
        <FilmProgress current={chapter} />
        <div className="hero__opening" aria-hidden="true">
          <span>SWEET LAB</span>
          <small>THE ART OF DESSERT</small>
        </div>
      </div>
      <div className="film__chapters">
        <section className="film__chapter film__masterpiece" id="home" data-chapter aria-labelledby="hero-title" tabIndex={-1}>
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
                <a className="button button--text" href="#surface">
                  Explore our world <span className="button__arrow" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
          <a className="hero__discover eyebrow" href="#surface">
            Scroll to discover <span className="button__arrow" aria-hidden="true" />
          </a>
        </section>
        <CinematicChapters inspected={inspected} narrated={narrated} onInspect={selectIngredient} onResume={onResume} />
      </div>
    </section>
  )
}
