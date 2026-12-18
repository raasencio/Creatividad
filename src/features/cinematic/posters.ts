import home from '../../assets/cinematic/film-home.webp'
import homeMobile from '../../assets/cinematic/film-home-mobile.webp'
import surface from '../../assets/cinematic/film-surface.webp'
import surfaceMobile from '../../assets/cinematic/film-surface-mobile.webp'
import anatomy from '../../assets/cinematic/film-anatomy.webp'
import anatomyMobile from '../../assets/cinematic/film-anatomy-mobile.webp'
import reconstruction from '../../assets/cinematic/film-reconstruction.webp'
import reconstructionMobile from '../../assets/cinematic/film-reconstruction-mobile.webp'
import finale from '../../assets/cinematic/film-finale.webp'
import finaleMobile from '../../assets/cinematic/film-finale-mobile.webp'

export const posters = {
  home: { desktop: home, mobile: homeMobile, alt: 'Assembled chocolate and strawberry cake suspended above its copper pedestal' },
  surface: { desktop: surface, mobile: surfaceMobile, alt: 'Ganache, chocolate sponge, whipped cream and strawberries separated above the pedestal' },
  anatomy: { desktop: anatomy, mobile: anatomyMobile, alt: 'Close view of the separated ganache, cocoa crumb, cream and strawberry layers' },
  reconstruction: { desktop: reconstruction, mobile: reconstructionMobile, alt: 'The cake layers move back together as the finishing decorations settle' },
  finale: { desktop: finale, mobile: finaleMobile, alt: 'Finished chocolate cake with fresh strawberries and curled chocolate decorations' },
} as const
