# SWEET LAB · Fase 2

La portada conserva el laboratorio, la identidad de marca y el pastel de la Fase 1. El pastel se ensambla y se separa dentro de una única escena WebGL. El cierre presenta el futuro constructor como una función pendiente.

## Arquitectura

| Módulo | Responsabilidad |
| --- | --- |
| `features/cinematic/timeline.ts` | Identificadores de capítulos e ingredientes, poses, puntos de interés y encuadres |
| `features/cinematic/useFilmScroll.ts` | Normaliza el scroll nativo según la posición de cada capítulo y coordina ScrollTrigger y GSAP |
| `components/three/CinematicPart.tsx` | Aplica traslación, rotación y escala a los grupos de mallas existentes. Ancla los marcadores de ingredientes |
| `components/three/CinematicCamera.tsx` | Combina encuadre narrativo, acercamiento manual y órbita. Adapta el campo de visión a pantallas verticales |
| `features/cinematic/CinematicChapters.tsx` | Textos editoriales, etiquetas, navegación directa y control para volver al recorrido |
| `components/three/HeroScene.tsx` y `CakeCanvas.tsx` | Carga WebGL, calidad adaptativa, entrada con puntero, teclado y tacto, y recuperación visual |
| `features/cinematic/posters.ts` | Selecciona un render de la propia escena para cada capítulo y tamaño de pantalla |

El lienzo permanece fijo mediante CSS mientras los capítulos lo atraviesan en el flujo normal. Ningún controlador sustituye la rueda o el desplazamiento vertical táctil. El progreso se actualiza en una referencia mutable para que la cámara, las mallas y la luz lo lean sin rerenderizar React en cada fotograma. Los controles HTML cambian de estado al pasar a otro capítulo, ingrediente o modo de exploración.

## Línea temporal y poses

Las coordenadas están en unidades locales del grupo del pastel. El eje Y indica la altura y Z se orienta hacia la cámara inicial.

| Hito | Progreso normalizado | Estado |
| --- | --- | --- |
| The Masterpiece | `0.00` | Pastel alineado sobre la plataforma. La base está en Y −1,52, la crema y la fruta en −1,18, el centro en −0,84 y el bizcocho superior en −0,45. La ganache y las decoraciones comparten la referencia del bizcocho superior. |
| Beyond the Surface | `0.23` | Se levantan las decoraciones y la cobertura. El bizcocho, la crema, el anillo de fresas y la base completan la separación en cascada hacia `0.39`. |
| The Anatomy of Flavor | `0.43` | Cinco encuadres recorren bizcocho, ganache, crema, fresas y rizos de chocolate a lo largo de `0.475`, `0.54`, `0.607`, `0.671` y `0.737`. Un marcador se ancla al ingrediente correspondiente. |
| From Imagination to Art | `0.76` | La base y el relleno recuperan su eje. Cierran después los bizcochos, la fruta, la ganache y las decoraciones. Cada pieza vuelve a su pose inicial. |
| Cierre | `1.00` | El pastel completo se muestra desde un ángulo distinto. **Start Creating** indica que el constructor pertenece a una fase futura. |

Cada capa tiene su intervalo de apertura y cierre. Las curvas se calculan a partir del progreso actual, por lo que retroceder restaura los mismos estados. En móvil se compacta la separación horizontal y se abre el encuadre durante el acercamiento para conservar el contexto.

## Interacción y accesibilidad

- En Anatomy of Flavor, los botones editoriales abren el ingrediente con ratón, teclado o tacto. La escena admite selección de mallas con puntero. El nombre, su descripción y el marcador muestran qué ingrediente está activo.
- La inspección manual tiene prioridad sobre el objetivo de cámara sugerido por el scroll. La narración sigue conservando su progreso. **Resume the film**, Escape o retomar el desplazamiento devuelven el control a la línea temporal.
- Arrastrar o pulsar las flechas con el lienzo enfocado orbita en torno al encuadre actual. En móvil solo se captura un gesto táctil predominantemente horizontal. El movimiento vertical desplaza la página.
- **Pause motion** detiene la animación ambiental. Con movimiento reducido se usan poses discretas, se suprime la oscilación ambiental y se conserva el control manual. Los cuatro enlaces de progreso exponen el capítulo actual con `aria-current`.

## Optimización y previsualización

La escena toma las geometrías, mapas PBR, materiales y fondos de la Fase 1. La carga del lienzo es diferida y los renders alternativos WebP parten de capturas transparentes de las poses reales en dos encuadres. Solo se solicita el fotograma de la etapa visible cuando se usa la alternativa. Las pantallas compactas usan menor densidad de píxeles, menos partículas y sombreado simplificado. La ventana oculta o una escena fuera de vista suspenden el render continuo. Al desmontar se eliminan observadores, eventos, animaciones y recursos locales de Three.js.

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 3000 --strictPort
npm run build
npm run preview
```

La compilación conserva las rutas relativas de Vite. Para validar como en GitHub Pages, sirve `dist/` desde un directorio padre que lo exponga en `/Creatividad/`. La Fase 2 fue aprobada para integrarse en `main` y publicarse en GitHub Pages con la versión `0.0.0`.

## Validación y resultados

- `npm ci`, ESLint, TypeScript y compilación completados. El verificador de Pages pasó contra la compilación servida bajo `/Creatividad/`, incluyendo JavaScript, CSS, imágenes, tipografías y mapas de bizcocho.
- En Chromium 156 se probaron las cinco composiciones a 1440 × 900 y 390 × 844, en ambos sentidos y sobre el mismo lienzo. Se comprobaron cambios de pose, enlaces directos, foco, órbita con teclado, Escape, pausa, movimiento reducido, selección táctil y arrastre horizontal sin bloquear el desplazamiento vertical.
- Con WebGL desactivado se comprobaron los cinco renders alternativos en cuatro resoluciones entre 320 y 1440 px. Un ensayo de pérdida de contexto devolvió la escena al render estático. La prueba principal no registró errores de consola. Three.js mantiene los avisos sobre `THREE.Clock` y la extensión de pérdida de contexto durante el cierre del renderizador.
- axe-core evaluó el enlace directo a anatomía con movimiento reducido y sin WebGL en escritorio y móvil. Se aprobaron 24 reglas en cada tamaño y no se detectaron infracciones en esa comprobación automatizada.
- La compilación contiene aproximadamente 121 kB de JavaScript inicial y 274 kB del módulo diferido WebGL, ambos medidos con gzip. Vite advierte por el tamaño del módulo 3D antes de comprimir. El fotograma alternativo inicial pesa 55 kB en escritorio y 25 kB en móvil.
- En una muestra local de Chromium con SwiftShader a 1160 × 760, se observó un FCP de 384 ms y un ritmo de aproximadamente 1 actualización de `requestAnimationFrame` por segundo en ese entorno. El renderizador activó calidad baja y dibujó a un DPR aproximado de 0,82. Esta observación corresponde a rasterización por software, no a una GPU física.

Quedan pendientes las pruebas en dispositivos físicos, Safari y el perfilado de rendimiento con GPU. La grabación del recorrido está hecha en Chromium y refleja el ritmo de fotogramas del entorno de captura.

La revisión posterior de los perfiles y las mediciones comparativas está en [Rendimiento de la Fase 2](FASE-2-RENDIMIENTO.md).

## Publicación y validación física

El flujo de GitHub Pages publica el artefacto de `dist/`. Vite conserva `base: './'` y la prueba pública exige que la entrada JavaScript compilada se cargue desde `/Creatividad/assets/`. El verificador recorre las cinco composiciones con WebGL y comprueba la órbita, la inspección de ingredientes y el retorno al inicio. En una sesión móvil emulada con WebGL deshabilitado comprueba un fotograma distinto para cada capítulo.

La entrega incluye perfiles gráficos adaptativos, agrupación de mallas, menor coste geométrico y actualización selectiva de sombras. Las mediciones de SwiftShader se documentan en el informe de rendimiento. Las pruebas en dispositivos físicos quedan pendientes. Incluyen navegación y gestos táctiles, calidad sostenida, GPU y memoria en escritorio y móvil, y compatibilidad con Safari e iOS.
