import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { chapters, ingredientAt, mix } from './timeline'
import type { FilmInput, IngredientId } from './timeline'

gsap.registerPlugin(ScrollTrigger)

export function useFilmScroll(root: RefObject<HTMLElement | null>, input: RefObject<FilmInput>, reduced: boolean, onResume: () => void) {
  const [chapter, setChapter] = useState(0)
  const [narrated, setNarrated] = useState<IngredientId>('sponge')
  const previous = useRef({ chapter: 0, ingredient: 'sponge' as IngredientId, manualStart: null as number | null, progress: 0 })

  useLayoutEffect(() => {
    const film = root.current
    if (!film) return
    const panels = [...film.querySelectorAll<HTMLElement>('.film__chapter[data-chapter]')]
    let offsets: number[] = []

    function update(trigger: ScrollTrigger) {
      const offset = trigger.progress * (trigger.end - trigger.start)
      const index = offsets.reduce((current, top, panel) => offset + 0.5 >= top ? panel : current, 0)
      const next = Math.min(index + 1, chapters.length - 1)
      const interval = offsets[next] - offsets[index]
      const fraction = interval > 0 ? Math.max(0, Math.min(1, (offset - offsets[index]) / interval)) : 0
      const progress = mix(chapters[index].start, chapters[next].start, fraction)
      previous.current.progress = progress

      if (input.current.focus) {
        const manualStart = previous.current.manualStart ?? progress
        previous.current.manualStart = manualStart
        if (Math.abs(progress - manualStart) > 0.008 || index !== 2) onResume()
      } else {
        previous.current.manualStart = null
      }

      const changedChapter = previous.current.chapter !== index
      if (changedChapter) {
        previous.current.chapter = index
        setChapter(index)
        input.current.yaw = 0
        input.current.pitch = 0
      }

      const ingredient = index === 2 ? ingredientAt(progress) : null
      if (ingredient && previous.current.ingredient !== ingredient.id) {
        previous.current.ingredient = ingredient.id
        setNarrated(ingredient.id)
      }
      const pose = reduced ? (ingredient?.still ?? chapters[index].still) : progress
      if (changedChapter || input.current.progress !== pose) {
        input.current.progress = pose
        input.current.invalidate?.()
      }
    }

    const trigger = ScrollTrigger.create({
      trigger: film,
      start: 'top top',
      end: 'bottom bottom',
      onRefresh: (self) => {
        const top = film.getBoundingClientRect().top
        offsets = panels.map((panel) => Math.min(self.end - self.start, panel.getBoundingClientRect().top - top))
        update(self)
      },
      onUpdate: update,
    })
    const fades = gsap.context(() => {
      if (reduced) return
      for (const panel of panels.slice(1)) {
        const copy = panel.querySelector('.film__copy')
        if (!copy) continue
        gsap.fromTo(copy, { opacity: 0, y: 22 }, {
          opacity: 1,
          y: 0,
          ease: 'none',
          scrollTrigger: { trigger: panel, start: 'top 84%', end: 'top 40%', scrub: true },
        })
        gsap.to(copy, {
          opacity: 0,
          ease: 'none',
          scrollTrigger: { trigger: panel, start: 'bottom 38%', end: 'bottom 14%', scrub: true },
        })
      }
    }, film)
    const fragment = window.location.hash.slice(1)
    const initialNavigation = requestAnimationFrame(() => {
      if (fragment && window.scrollY === 0) panels.find((panel) => panel.id === fragment)?.scrollIntoView()
    })
    return () => {
      cancelAnimationFrame(initialNavigation)
      trigger.kill()
      fades.revert()
    }
  }, [root, input, reduced, onResume])

  const resetFocusAnchor = useCallback(() => { previous.current.manualStart = previous.current.progress }, [])
  return { chapter, narrated, resetFocusAnchor }
}
