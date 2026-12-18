# SWEET LAB · Rendimiento de la Fase 2

La revisión se hizo sobre `desarrollo/fase-2`, versión `0.0.0`. Se conservaron la composición, las texturas, la línea temporal y los controles. Las optimizaciones se concentran en el coste de producir cada fotograma y en la selección del perfil gráfico.

## Método

Se midieron dos compilaciones de producción, una del estado recibido y otra con los cambios. La instrumentación vivía en copias temporales. Chromium 156 usó ANGLE con Vulkan y **SwiftShader Device (Subzero)**. La ventana fue de 1160 × 760 CSS px y se usó el mismo encuadre de *The Anatomy of Flavor*. Cada muestra se tomó después de la carga y estabilización inicial, durante aproximadamente 5,2 s. Los modos forzados se usaron solo en las copias de la prueba, para impedir que una caída de calidad cambiara el caso que se medía.

Las llamadas y los triángulos son medianas informadas por `WebGLRenderer.info`. Incluyen pases de sombras cuando se ejecutan en el fotograma medido. El tiempo de envío mide la llamada a `render` en el hilo de JavaScript y **no** el tiempo de GPU. Los FPS son fotogramas de la escena entregados a Three.js por segundo dentro de la ventana, con la contrapresión de Chromium. Por eso también se incluye el número de fotogramas y no se deduce el FPS a partir de la mediana del intervalo.

No hay un dispositivo gráfico expuesto al contenedor para hacer una comparación con aceleración física. Chromium con el rasterizador de software deshabilitado no pudo crear un contexto WebGL 2 y no informó un dispositivo GPU utilizable. Los números siguientes corresponden a software. Quedan pendientes GPU física, teléfonos y Safari.

## Antes y después

| Caso · SwiftShader | Canvas antes → después | Llamadas antes → después | Triángulos antes → después | FPS de la muestra antes → después |
| --- | --- | ---: | ---: | ---: |
| Baja, resolución configurada por la aplicación | 627 × 540 → 512 × 441 | 81 → 43 | 144.258 → 67.034 | 2,11 → 4,22 · 11 → 22 fotogramas |
| Baja, resolución igualada | 627 × 540 → 627 × 540 | 81 → 43 | 144.258 → 67.034 | 3,45 → 4,22 · 18 → 22 fotogramas |
| Alta, encuadre de análisis fijo | 765 × 659 → 765 × 659 | 117 → 43 | 329.922 → 206.074 | 0,19 → 0,58 · 1 → 3 fotogramas |
| Alta, sombras desactivadas para la prueba | 765 × 659 → 765 × 659 | 81 → 43 | 206.074 → 206.074 | 0,77 → 1,53 · 4 → 8 fotogramas |
| Media nueva, resolución igualada con la prueba baja | 627 × 540 | 53 | 181.566 | 0,77 · 4 fotogramas |

En baja hay un **47 % menos de llamadas** y un **54 % menos de triángulos**. Con el mismo canvas, la muestra pasó de 3,45 a 4,22 FPS. Las dos mediciones anteriores en baja dieron 2,11 y 3,45 FPS con iguales dimensiones, por lo que la magnitud de la mejora varía entre corridas. En alta, la prueba sin sombras conserva el mismo número de triángulos. La reducción de llamadas en ese caso proviene de la agrupación de mallas. La muestra alta anterior añadió 36 llamadas y 123.848 triángulos en su fotograma con sombras. La versión actualiza el mapa al modificar la pose y a una cadencia menor durante la oscilación ambiental. En la toma alta fija, la mediana reutilizó el mapa. Las muestras altas con SwiftShader son demasiado pequeñas para extrapolar FPS.

| Inventario · perfil bajo | Antes | Después |
| --- | ---: | ---: |
| Objetos de malla | 82 | 40 |
| Geometrías de escena | 47 | 30 |
| Materiales distintos | 72 | 30 |
| Texturas de escena | 6 | 6 |
| Texturas registradas por el renderizador | 9 | 9 |
| Búferes geométricos activos en CPU | 1.849 KiB | 702 KiB |
| Estimación RGBA8 de nivel base de las texturas de escena | 3.280 KiB | 3.280 KiB |
| Heap JS de una muestra CDP | 15,50 MiB | 14,35 MiB |
| Backing storage de una muestra CDP | 5,84 MiB | 3,08 MiB |

Los búferes de geometría excluyen las matrices de instancias. La estimación RGBA8 excluye mipmaps, formatos internos, framebuffer y mapas de sombras. El heap y su backing storage son instantáneas puntuales del renderer de Chromium, sensibles a recolección de basura y compilación de shaders. No representan VRAM ni una prueba de fugas.

## Qué cambió

- El anillo de once fresas usa tres lotes instanciados para pieles, cortes y semillas. Comparten las mallas, materiales y matrices locales. Los cálices de las fresas enteras también se agrupan y reutilizan geometrías. Los lotes siguen perteneciendo al grupo interactivo correspondiente.
- El bizcocho vuelve a usar índices después de asignar sus UV. Se conservan las costuras de la textura y se eliminan vértices idénticos. Baja reduce subdivisión de las piezas pequeñas y el coste de algunos recubrimientos. Se mantienen los mapas PBR, los puntos de luz, el escenario y la iluminación de entorno.
- GSAP y ScrollTrigger controlan animación editorial y progreso. React actualiza el capítulo y el ingrediente al cruzar sus límites. React Three Fiber lee el progreso de una referencia y evita volver a componer las partes o la cámara cuando su pose está estable. En la entrada medida de la escena, los commits observados del componente del pastel bajaron de 3 a 1. Catorce pasos de scroll dentro del mismo ingrediente no causaron commits de Hero, HeroScene, CakeCanvas o Pastry en ninguna de las dos versiones. La sincronización por referencias ya evitaba commits en ese tramo.
- La escena usa renderizado bajo demanda. El pulso ambiental solicita fotogramas a la cadencia del perfil. Se cancela al pausar o dejar de verla. El controlador bloquea el render cuando la escena está fuera de pantalla o la pestaña está oculta. Con el lienzo completamente fuera de vista se observaron 0 fotogramas en 2,6 s, antes y después. Al simular `document.hidden` se observó 1 antes y 0 después en 2 s, tras esperar la transición.

## Perfiles

| Perfil | Entrada y presupuesto |
| --- | --- |
| Alta | Se prueba desde media cuando hay capacidad declarada y tres ventanas consecutivas de al menos 55 FPS. DPR hasta 1,5, geometría detallada y sombra de 1024 px. Objetivo cercano a 60 FPS. |
| Media | Punto de partida usual en WebGL 2. DPR hasta 1,15, subdivisión intermedia, sombra de 512 px. Objetivo de al menos 30 FPS. |
| Baja | Punto de partida con rasterizador de software o capacidad limitada. Tope de 30 FPS, DPR hasta 0,95 en GPU y 0,67 en software, y sombra de contacto de la peana. |
| Alternativa visual | Directa si falta WebGL 2 o se pierde el contexto. También se activa tras dos ventanas de baja por debajo de 14 FPS. Los renders del recorrido y la navegación siguen disponibles. |

Tras un calentamiento inicial se observan ventanas de al menos 1,6 s. Se baja de alta por debajo de 42 FPS y de media por debajo de 29 FPS durante dos ventanas. Una bajada impide volver a subir en esa sesión para evitar oscilaciones. La prueba de rendimiento se suspende con la escena pausada o fuera de vista.

## Validación

- ESLint, TypeScript, compilación Vite y verificación de la compilación bajo `/Creatividad/` finalizaron correctamente.
- Con movimiento reducido se verificaron el lienzo persistente, la deconstrucción y el retorno al inicio, la selección de fresas y Escape. El verificador de Pages usa ese modo para comprobar las poses y la órbita en un runner de software sin competir con la evaluación automática de fluidez.
- Con animación activa, Chromium con SwiftShader inició en baja, renderizó 3D y pasó automáticamente a los fotogramas por rendimiento insuficiente. Con WebGL deshabilitado, la alternativa se abrió directamente y funcionó el enlace a anatomía en el tamaño móvil.
- Se contrastaron visualmente las capturas del mismo encuadre y canvas antes y después. Las mediciones originales de cada muestra se entregan en JSON.

La revisión de `desarrollo/fase-2` fue aprobada para su publicación en `main` con la versión `0.0.0`. Los objetivos de fluidez en GPU física quedan pendientes de verificación.
