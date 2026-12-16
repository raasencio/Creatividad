# SWEET LAB · Fase 1 finalizada

La versión refinada de la Fase 1 fue aprobada para su publicación.

## Dirección artística

La portada llena la pantalla con un laboratorio de chocolate iluminado al atardecer. La tipografía Bodoni Moda, la paleta previa y la navegación transparente forman parte de la misma composición. El pastel reúne bizcocho poroso, ganache, crema y fresas. Una apertura de marca de 1,25 segundos acompaña la transición al escenario. Los enlaces internos y controles usan HTML semántico.

La referencia guía la distribución, la luz cálida y la separación de capas. El escenario usa una interpretación propia con un laboratorio de fondo, una peana de cobre y una órbita fina. El pastel combina superficies calculadas y una textura macro original. El acabado conserva una dirección estilizada frente a una fotografía de pastelería real. El fondo del laboratorio es una imagen original estática sin pastel. El pastel, las fresas, el chocolate líquido, la peana, la órbita y las migas se renderizan en el navegador como geometrías 3D independientes.

Se conservan el símbolo de la marca, la variante compacta, el favicon, Bodoni Moda, DM Sans y la paleta de chocolate `#261610`, vainilla `#F7EBDD`, beige `#D5B89C`, fresa `#B82F42` y caramelo `#C69857`. Los tokens tipográficos y de color se mantienen en `styles/tokens.css`.

## Arquitectura

| Módulo | Responsabilidad |
| --- | --- |
| `sections/Hero.tsx` y `styles/hero.css` | Portada, apertura tipográfica, composición adaptable y enlaces |
| `components/three/HeroScene.tsx` | Detección de WebGL 2, carga diferida, controles y alternativa visual |
| `components/three/CakeCanvas.tsx` | Cámara, iluminación, reflejos locales, ajustes de calidad y renderizado |
| `components/three/Pastry.tsx` | Ensamblaje de capas, ingredientes, partículas y animación |
| `components/three/pastryGeometry.ts` y `spongeTexture.ts` | Perfiles orgánicos y carga del material PBR del bizcocho |
| `components/three/strawberryGeometry.ts` y `Strawberry.tsx` | Fruta entera y en corte, semillas instanciadas, cáliz y materiales |

React Three Fiber organiza los objetos. Drei aporta la cámara, luces de entorno y el monitor de rendimiento. La pulpa de fresa se genera en el navegador. El bizcocho carga mapas PBR locales al inicializar la escena. Los fondos WebP se sirven en dos tamaños. La alternativa visual es un render real de la escena refinada en WebP transparente en dos encuadres. Las rutas de Vite son relativas.

## Interacción y calidad

- Con el ratón, el cursor desplaza la cámara. Arrastrar con ratón o pantalla táctil permite orbitar el pastel. La superficie con foco también admite las flechas del teclado.
- El control de pausa detiene la animación automática y permite seguir orbitando. `prefers-reduced-motion` prescinde de la apertura, del desplazamiento automático, del movimiento por cursor y de la animación de los ingredientes.
- La escena se carga tras detectar WebGL 2. La alternativa WebP permanece visible durante la carga y vuelve a mostrarse si se pierde el contexto. Si WebGL 2 falta, el navegador puede usar la alternativa sin solicitar el módulo 3D.
- Los dispositivos compactos o con puntero táctil usan menor densidad de píxeles, geometría y mapas de menor resolución, y menos partículas. El monitor de rendimiento de Drei puede reducir la calidad en escritorio. El renderizado continuo se suspende fuera de pantalla y al pausar.
- Home y Our Process siguen siendo los destinos activos. La galería y el constructor completo quedan para fases posteriores.

## Validación

- ESLint, TypeScript y la compilación de producción finalizaron correctamente.
- Playwright con Chromium 156 comprobó WebGL real a 390 × 844, 820 × 1180, 1440 × 900 y 1920 × 1080. Se verificaron cambios visibles en el lienzo con la animación, el ratón, el teclado y el arrastre táctil. También se verificaron la pausa, el movimiento reducido, la navegación y el retorno del foco del menú.
- La compilación servida desde `/Creatividad/` cargó sus recursos con rutas relativas. No se registraron errores de consola. Se generaron capturas reales del escritorio y del móvil.
- Con WebGL desactivado se comprobó el diseño en 12 tamaños entre 320 y 1920 px, con la alternativa cargada y sin solicitar el módulo 3D. Se forzó además una pérdida de contexto en la escena activa y se verificó que volvía a mostrarse la imagen.
- axe-core comprobó reglas WCAG 2.0 y 2.1 A y AA en escritorio y Pixel 7 emulado, incluido el menú desplegado, sin detectar infracciones en esos estados.

## Límites técnicos

El módulo 3D se carga aparte y pesa alrededor de 271 kB comprimido con gzip. Los tres mapas WebP del bizcocho añaden cerca de 261 kB de recursos locales. Vite advierte por el tamaño de ese módulo antes de comprimirlo. React Three Fiber emite un aviso de obsolescencia de `THREE.Clock` con las dependencias actuales. La validación móvil utiliza emulación y la escena se renderizó mediante SwiftShader en Chromium. Safari, dispositivos físicos y rendimiento en GPU móvil quedan pendientes.

## Refinamiento artístico del pastel

| Ingrediente | Cambios |
| --- | --- |
| Bizcocho | Cada capa tiene un perfil distinto, cantos tostados, irregularidades en la silueta y migas instanciadas. Las caras cortadas usan coordenadas planas. El canto usa coordenadas cilíndricas. Los mapas de albedo, normales, rugosidad y oclusión se comparten entre capas. |
| Ganache | Cobertura de espesor variable con gotas que forman cuellos y extremos redondeados. El material combina una base de cacao con un reflejo más amplio y suave que el del metal de la peana. |
| Crema | Perfil más grueso con ondulaciones, huecos moldeados para las fresas y variaciones cálidas en los pliegues. El material difunde más la luz y tiene menos capa especular que la ganache. |
| Fresa | Mallas asimétricas para fruta entera y mitades cerradas. Las semillas ocupan cavidades modeladas y la pulpa tiene fibras y un corazón más claro. Las hojas tienen nervio, curvatura y borde irregular. |
| Chocolate | Los trozos tienen fracturas, biseles y materiales diferenciados en la cara y el canto. La cinta líquida conserva su posición con un reflejo menos duro. |

El material de bizcocho parte de una imagen macro original creada para este proyecto con OpenAI Image Generation. El albedo se preparó como mosaico y sus variaciones locales de luminancia se usaron para derivar las normales y el mapa combinado de oclusión y rugosidad. Son mapas derivados de imagen, sin altura medida por escaneo. La geometría, la pulpa, las decoraciones y la luz se crearon para este sitio. Se evaluó la incorporación de GLB o glTF. Las mallas propias permiten controlar la separación de capas, integrar el relleno y compartir un solo juego de texturas sin incorporar modelos de terceros.

El nivel alto usa sombras de la luz principal. El nivel compacto mantiene los materiales con menos subdivisiones, densidad de píxeles y anisotropía, y prescinde del pase de sombras. El mapa de reflejos se genera una vez por montaje, y el nivel bajo conserva el control de órbita. El render en tiempo real se validó con rasterización por software. Sigue pendiente medir FPS y consumo en teléfonos físicos.

### Verificación del refinamiento

- Pasaron `npm run lint`, `npm run typecheck` y `npm run build`. Se conservaron las advertencias documentadas del tamaño del módulo y de `THREE.Clock`.
- Se capturaron escritorio y móvil antes y después con movimiento reducido. Se revisó el pastel frontal, girado a la derecha y desde un ángulo elevado a la izquierda. Chromium cargó los tres mapas del bizcocho desde el subdirectorio de producción.
- En Chromium se repitieron las pruebas de arrastre, teclado, toque, pausa, menú, movimiento reducido y adaptación. Se comprobó el póster sin WebGL en 12 tamaños y tras una pérdida forzada del contexto. No se registraron errores de consola durante la prueba principal. axe-core no detectó infracciones en los estados probados en escritorio ni en Pixel 7 emulado.

## Publicación

El flujo `.github/workflows/pages.yml` instala las dependencias del archivo de bloqueo, ejecuta ESLint, TypeScript y la compilación, y publica `dist/` mediante GitHub Actions. La verificación posterior abre la URL devuelta por Pages y comprueba las rutas de recursos, los mapas PBR, la animación, el control de órbita y la alternativa sin WebGL.

La fuente **GitHub Actions** se selecciona en los ajustes de Pages del repositorio. La comprobación de rendimiento y compatibilidad en dispositivos físicos sigue pendiente.

Si se selecciona **Deploy from a branch** con `main` y `/ (root)`, Pages publica el HTML de desarrollo. Ese HTML conserva el título y pide `/src/main.tsx`, una ruta que no corresponde al JavaScript compilado de `/Creatividad/`. La compilación de Vite transforma la entrada y genera rutas relativas para los recursos de `dist/`. El verificador comprueba esa entrada en la URL pública y guarda una captura de Chromium como artefacto de la ejecución.
