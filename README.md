# SWEET LAB — The Art of Dessert

Estudio ficticio de pastelería experimental que propone tratar los postres como obras de arte. La creatividad no tiene límites, incluso cuando se trata de crear algo delicioso.

El proyecto nació como una **Actividad Colegial de Web**. Su objetivo es construir por fases una experiencia editorial, interactiva y tridimensional que explore la relación entre forma y sabor.

## Estado del proyecto

**Fase 1 finalizada y aprobada.**

La revisión creativa de la fase 1 incorpora una portada de pantalla completa y una escena WebGL con un pastel de chocolate y fresa en capas suspendidas. Es posible explorar el pastel con ratón, pantalla táctil o teclado. **Create your dessert** indica que el constructor llegará en una fase posterior. La galería y el sistema de personalización siguen pendientes.

## Tecnologías

React, Vite, TypeScript, CSS moderno y ESLint. Three.js, React Three Fiber y Drei renderizan la escena con texturas PBR locales y geometrías procedurales. La portada usa fondos WebP, tipografías locales y una captura de la propia escena como alternativa sin WebGL 2. GSAP con ScrollTrigger y Zustand quedan disponibles para fases posteriores.

## Desarrollo local

Usa Node.js 22.13 o posterior dentro de la serie 22, o Node.js 24 o posterior. La fase se verificó con Node.js 24.

```sh
npm ci
npm run dev
```

Abre la dirección que muestra Vite en la terminal. Para revisar el código y probar la versión de producción localmente:

```sh
npm run lint
npm run typecheck
npm run build
npm run preview
```

La compilación genera `dist/` con rutas relativas, listas para servir el sitio bajo un subdirectorio como el de GitHub Pages. El flujo de GitHub Actions publica ese directorio al actualizar `main` y verifica la escena en la URL que devuelve Pages. La fuente de publicación del repositorio se configura en **Settings → Pages → Build and deployment → Source → GitHub Actions**.

## Estructura

| Ruta | Responsabilidad |
| --- | --- |
| `src/App.tsx` | Composición de la página y enlace para saltar al contenido |
| `src/components/layout/` | Identidad tipográfica y pie de página |
| `src/components/navigation/` | Menú accesible y destinos del sitio |
| `src/sections/` | Portada y sección del proceso creativo |
| `src/components/three/` | Carga progresiva, controles, cámara, escena y geometrías del pastel |
| `src/styles/` | Tokens, estilos, apertura de marca y composición adaptable |
| `src/assets/` | Fondos WebP, alternativa visual y fotografía editorial previa |
| `public/` | Favicon y licencias tipográficas |
| `docs/` | Decisiones de diseño y validación |

[Documentación de la fase 1](docs/FASE-1.md)
