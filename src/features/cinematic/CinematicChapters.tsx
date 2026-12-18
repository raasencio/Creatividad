import { chapters, ingredients } from './timeline'
import type { IngredientId } from './timeline'

export function FilmProgress({ current }: { current: number }) {
  const active = Math.min(current, 3)
  return (
    <nav className="film__progress" aria-label="Cinematic chapters">
      <ol>
        {chapters.slice(0, 4).map(({ id, label }, index) => {
          const number = String(index + 1).padStart(2, '0')
          return (
            <li key={id}>
              <a href={'#' + id} aria-label={number + ' — ' + label} aria-current={active === index ? 'step' : undefined}>
                <span aria-hidden="true">{number}</span>
              </a>
            </li>
          )
        })}
      </ol>
      <span className="film__progress-label" aria-hidden="true">{chapters[active].label}</span>
    </nav>
  )
}

type AnatomyProps = {
  inspected: IngredientId | null
  narrated: IngredientId
  onInspect: (id: IngredientId) => void
  onResume: () => void
}

export function CinematicChapters({ inspected, narrated, onInspect, onResume }: AnatomyProps) {
  const ingredient = ingredients.find((item) => item.id === (inspected ?? narrated)) ?? ingredients[0]

  return (
    <>
      <section className="film__chapter film__surface" id="surface" data-chapter aria-labelledby="surface-title" tabIndex={-1}>
        <div className="film__copy">
          <h2 id="surface-title">BEYOND THE <em>SURFACE.</em></h2>
          <p className="film__description">Every masterpiece begins with layers of imagination.</p>
        </div>
      </section>
      <section
        className="film__chapter film__anatomy"
        id="anatomy"
        data-chapter
        aria-labelledby="anatomy-title"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && inspected) {
            event.preventDefault()
            onResume()
          }
        }}
      >
        <div className="film__copy">
          <h2 id="anatomy-title">THE ANATOMY <em>OF FLAVOR.</em></h2>
          <div className="film__ingredient" id="ingredient-detail">
            <h3>{ingredient.name}</h3>
            <p>{ingredient.description}</p>
          </div>
          <div className="film__ingredient-options" role="group" aria-label="Explore an ingredient">
            {ingredients.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={inspected === item.id}
                aria-controls="ingredient-detail"
                data-narrated={ingredient.id === item.id}
                onClick={() => inspected === item.id ? onResume() : onInspect(item.id)}
              >
                {item.name}
              </button>
            ))}
          </div>
          <button
            className="film__resume"
            type="button"
            disabled={!inspected}
            onClick={(event) => {
              const selected = event.currentTarget.previousElementSibling?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
              onResume()
              selected?.focus({ preventScroll: true })
            }}
          >
            Resume the film <span aria-hidden="true">↓</span>
          </button>
          <span className="visually-hidden" role="status">
            {inspected ? ingredient.name + '. ' + ingredient.description : ''}
          </span>
        </div>
      </section>
      <section className="film__chapter film__reconstruction" id="reconstruction" data-chapter aria-labelledby="reconstruction-title" tabIndex={-1}>
        <div className="film__copy">
          <h2 id="reconstruction-title">FROM IMAGINATION <em>TO ART.</em></h2>
          <p className="film__description">Every ingredient is a possibility. Every creation is unique.</p>
        </div>
      </section>
      <section className="film__chapter film__finale" id="finale" data-chapter aria-labelledby="finale-title" tabIndex={-1}>
        <div className="film__copy">
          <h2 id="finale-title">YOUR IMAGINATION <em>HAS NO RECIPE.</em></h2>
          <p className="film__description">Create something that has never existed before.</p>
          <div className="hero__actions">
            <div className="hero__creator">
              <button className="button button--filled" type="button" disabled aria-describedby="finale-status">Start creating</button>
              <small id="finale-status">Coming in a future phase</small>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
