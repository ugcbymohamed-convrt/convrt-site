---
title: "Los visitantes de tu web no reproducen la demo. ¿Deberías grabarla de nuevo?"
excerpt: "Averigua si los visitantes pueden ver el reproductor de tu demo SaaS, deciden reproducirla y entienden su apertura antes de invertir en sustituir el vídeo."
category: SaaS Video Marketing
status: published
author: CONVRT Studio
authorType: organization
publishedAt: 2026-12-28
translationGroup: website-demo-video-low-play-rate
image: /blog/website-demo-video-low-play-rate/website-demo-video-low-play-rate.webp
imageAlt: "Una mano señala gráficos de barras y líneas de colores en la pantalla de una tableta"
ogImage: /blog/website-demo-video-low-play-rate/website-demo-video-low-play-rate-og.webp
related: [portada-saas-video-vs-demo-interactiva, guion-video-demo-saas, coste-actualizar-demo-saas-parche-o-rodaje]
seoTitle: "Pocas reproducciones de tu vídeo demo: ¿volver a grabar? | CONVRT Studio"
metaDescription: "Diagnostica la baja tasa de reproducción de tu demo web mediante exposición, inicios y retención. Prueba dos miniaturas antes de encargar otro vídeo."
---

Tu equipo de marketing lleva semanas preparando una demostración de software de dos minutos. El vídeo está en la página de inicio, pero la analítica registra muy pocas reproducciones. Ventas quiere un vídeo más corto, la dirección propone cambiar de presentador y el equipo web cree que hay que colocar el reproductor en la primera pantalla de la página.

Antes de reservar otro rodaje, distingue tres problemas: los visitantes que nunca encuentran un reproductor operativo, los que lo ven pero deciden no reproducir el vídeo y los que empiezan a verlo pero se marchan antes de apreciar el valor del producto. Cada uno exige una intervención diferente. Un nuevo presentador no puede solucionar un reproductor que no carga en el móvil, y una nueva miniatura no puede corregir una demostración inexacta.

Parte del vídeo que ya tienes, instrumenta el recorrido hasta la reproducción y prueba el cambio pertinente más pequeño. Encarga un nuevo montaje o rodaje cuando la evidencia señale al propio contenido, no a la forma de presentarlo.

## Mide las oportunidades de ver el vídeo, no solo las reproducciones

Una demo en una web puede perder a un visitante interesado en distintas etapas. La página tiene que cargar; el reproductor debe ser visible y funcionar; el visitante tiene que decidir si pulsa reproducir; y la apertura debe explicar por qué merece la pena seguir mirando. Finalmente, la página ha de ofrecer un paso siguiente adecuado. Un único porcentaje no permite diagnosticar todas esas etapas.

Las plataformas de alojamiento de vídeo tienen sus propias definiciones. Por ejemplo, la [documentación de analítica de Wistia](https://support.wistia.com/en/articles/8215868-analytics-troubleshooting) distingue las cargas del contenido multimedia, las reproducciones totales y las reproducciones únicas, y utiliza estas últimas para calcular la tasa de reproducción. Que se cargue el contenido no significa que alguien haya mirado el reproductor. Sus definiciones y filtros también pueden diferir de los de la analítica de tu web. No dividas los eventos de reproducción sin depurar, incluidas las repeticiones, entre los visitantes únicos de una página y llames al resultado una tasa de reproducción comparable.

Para este diagnóstico, define tu propio embudo basado en sesiones. Selecciona las sesiones elegibles de la página que contiene la demo y utiliza el mismo identificador de vídeo, intervalo de fechas y población medible conforme al consentimiento para las cuatro primeras etapas. Cuenta cada etapa cumplida como máximo una vez por sesión, en orden. Decide antes de recoger datos qué hace visible al reproductor: por ejemplo, que al menos la mitad esté dentro de la parte visible de la pantalla durante un segundo continuo. Es una regla de medición propuesta, no una norma del sector ni una prueba de atención. Comprueba por separado que el reproductor está listo: ver un espacio reservado vacío no constituye una oportunidad útil de reproducir el vídeo.

| Etapa | Métrica de diagnóstico propuesta | Qué te indica |
| --- | --- | --- |
| Visita elegible a la página | Sesiones con la página y versión del vídeo asignadas | Oportunidad de encontrar la experiencia |
| Reproductor visible y operativo | Sesiones expuestas que cumplen el criterio / sesiones elegibles | Si la presentación ofrece al visitante la posibilidad de verlo |
| Inicio voluntario | Sesiones expuestas con inicio por acción del usuario / sesiones expuestas | Si la invitación consigue que se pulse reproducir |
| Progreso inicial | Sesiones iniciadas que alcanzan el momento elegido de demostración / sesiones iniciadas | Si la apertura conduce al espectador hasta la demostración relevante |
| Acción de negocio | Pasos siguientes cualificados / todas las sesiones elegibles asignadas | Si la experiencia completa ayuda al comprador a avanzar |

Da un nombre propio a la métrica de inicios por sesión expuesta, en lugar de tratarla como si fuera la tasa de reproducción de la plataforma de alojamiento. Una web con reproducción automática necesita otra definición de intención: que el vídeo arranque solo no demuestra que alguien haya decidido verlo. Para el experimento que se describe más adelante, utiliza reproducción mediante clic en ambas variantes. Excluye el tráfico de prueba y registra las pérdidas de medición. No cuentes las sesiones no medibles por motivos de consentimiento o bloqueadores como si fueran personas que con seguridad no han visto el vídeo.

Si utilizas GA4, comprueba la implementación antes de interpretar el panel. La [documentación de medición mejorada de Google](https://support.google.com/analytics/answer/9216061?hl=en) especifica eventos de vídeo automáticos para vídeos de YouTube incrustados con compatibilidad con la API de JavaScript. No promete que cualquier reproductor de terceros o alojado en tu propio servidor emita esos eventos. Puede hacer falta una integración independiente. Confirma con una sesión de prueba que los eventos se registran una sola vez, contienen el identificador de recurso previsto y no incluyen datos personales. Un evento de progreso tampoco demuestra necesariamente que el espectador haya visto todos los segundos anteriores, especialmente si puede avanzar por el vídeo.

## Tres patrones que requieren soluciones diferentes

Las cifras siguientes son ficticias y deliberadamente simplificadas. Cada fila representa una web diferente con 1.000 sesiones elegibles medibles. Los recuentos están depurados de duplicados y las etapas se encadenan en el orden anterior. El momento de demostración es un instante temprano elegido dentro de la misma demo. Los valores sirven para explicar el diagnóstico, no como tasas esperadas ni referencias externas.

| Patrón | Sesiones expuestas | Inicios voluntarios | Llegan al momento de demostración | Tasa de exposición | Inicios entre expuestas | Llegada a demostración entre quienes empiezan |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A: pocos ven el reproductor | 250 | 100 | 75 | 25 % | 40 % | 75 % |
| B: pocos deciden reproducir | 800 | 100 | 75 | 80 % | 12,5 % | 75 % |
| C: abandono temprano | 800 | 320 | 80 | 80 % | 40 % | 25 % |

Los patrones A y B tienen el mismo total de inicios. Sin embargo, A justifica investigar el diseño y la carga de la página, mientras que B justifica probar la invitación a reproducir. En C, el mayor número de inicios oculta una apertura que quizá está perdiendo espectadores antes de enseñar la tarea importante. Ningún patrón demuestra una causa por sí solo. Examina la fuente de adquisición, el dispositivo, la intención de la visita y el perfil del comprador antes de decidir el paso siguiente. Un cliente existente que visita la web para iniciar sesión podría no tener ningún motivo para ver una demo comercial.

### Patrón A: comprueba el reproductor antes de invertir en producción

Abre la página en un móvil real con una conexión móvil habitual y sigue el recorrido desde el anuncio o el resultado de búsqueda. ¿Aparece el vídeo después del contenido que buscaba el visitante? ¿El botón de reproducción es visible, puede utilizarse con el teclado y tiene una etiqueta clara? ¿Pulsarlo inicia el vídeo de forma fiable? ¿El estado del consentimiento cambia el funcionamiento del reproductor incrustado? ¿Se puede entender la página y dar el paso siguiente sin ver el vídeo?

La [guía de rendimiento de vídeo de web.dev](https://web.dev/learn/performance/video-performance) explica cómo afectan a la carga las imágenes de portada del reproductor, las opciones de precarga y los reproductores incrustados. Sus recomendaciones dependen del contexto de la página: priorizar una imagen también puede competir con recursos más importantes, y los navegadores no siempre respetan todas las indicaciones de precarga. Pide al equipo web que compruebe el rendimiento y la disponibilidad real del reproductor. No apliques indiscriminadamente una regla de carga diferida a un vídeo destacado de la página de inicio.

Si los visitantes rara vez llegan al reproductor, prueba otro emplazamiento sin cambiar el vídeo. Mantén accesibles el texto importante y la acción de conversión. Si la página de producto necesita otro formato, consulta nuestra [guía para elegir entre vídeo y demo interactiva](https://www.convrt.studio/es/blog/portada-saas-video-vs-demo-interactiva), en lugar de dar por hecho que la demostración grabada debe ocupar el bloque principal.

## Prueba dos imágenes de portada con exactamente el mismo vídeo

Supongamos que un SaaS ficticio de elaboración de informes tiene una demo de 90 segundos que enseña a una responsable de finanzas a convertir una exportación de hoja de cálculo en un resumen mensual. La imagen de portada actual muestra a quien presenta el producto en un escritorio. La alternativa muestra el informe terminado en la interfaz real de la demo, con un tamaño que permite leerlo. Ambas imágenes fijas proceden de material aprobado. Ninguna promete algo que el vídeo no pueda demostrar.

No cambies aún la apertura del vídeo. La pregunta es si la imagen fija hace que la demostración existente resulte más pertinente para el visitante previsto. Una miniatura que promete una tarea distinta haría engañoso el experimento.

| Elemento | Versión A | Versión B |
| --- | --- | --- |
| Imagen de portada del reproductor | Presentador con el informe ficticio | Primer plano del informe ficticio terminado |
| Vídeo y sonido subyacentes | Mismo máster de 90 segundos | Mismo máster de 90 segundos |
| Emplazamiento y controles | Iguales | Iguales |
| Proporciones, resolución y tratamiento de carga de la imagen | Equivalentes | Equivalentes |
| Titular, llamada a la acción y oferta que rodean el vídeo | Sin cambios | Sin cambios |
| Asignación | Aleatoria | Aleatoria |
| Métrica principal | Inicios voluntarios por sesión expuesta | Misma definición |
| Métricas de control | Exposición, progreso inicial y acciones cualificadas por sesión asignada | Mismas definiciones |

Utiliza el mismo diseño del botón de reproducción y el mismo nombre accesible, no un botón más grande en una de las imágenes. Iguala el peso de los archivos tanto como sea posible para que una portada que carga más rápido no se confunda con una preferencia creativa. Confirma que las pantallas pequeñas no recortan las etiquetas importantes del informe. En un experimento separado puedes probar el texto del botón, la indicación de duración o la ubicación. Cambiarlo todo a la vez puede decirte si el conjunto es mejor, pero no qué elemento ha marcado la diferencia.

La [guía de pruebas A/B de Wistia, del 2 de octubre de 2026](https://support.wistia.com/en/articles/8215131-a-b-testing), documenta la comparación aleatoria de contenidos incrustados en planes de pago compatibles y describe informes de reproducción e interacción. También señala que la asignación puede utilizar una cookie. Es un ejemplo de un método admitido por una plataforma de alojamiento, no evidencia de que una clase de miniatura supere a otra. El equipo debe comprobar el acceso de la cuenta, la implementación de la medición y los requisitos de consentimiento antes de realizar el experimento.

### Una decisión ilustrativa, no un objetivo universal

Supongamos 500 sesiones asignadas y medibles por variante, con 400 sesiones expuestas en cada una. A genera 80 inicios voluntarios y B genera 120. Son un 20 % frente a un 30 % entre las sesiones expuestas, una diferencia de diez puntos porcentuales. Si el 60 % de quienes empiezan en A y el 35 % en B alcanzan el momento de demostración, los recuentos son 48 y 42. En A, el 9,6 % de las sesiones asignadas llega a ese momento; en B, el 8,4 %. En este ejemplo, más inicios no han producido más llegadas al momento relevante.

| Métrica | A | B |
| --- | ---: | ---: |
| Sesiones asignadas medibles | 500 | 500 |
| Sesiones expuestas | 400 | 400 |
| Inicios | 80 | 120 |
| Inicios / expuestas | 20 % | 30 % |
| Llegadas al momento de demostración / inicios | 60 % | 35 % |
| Llegadas al momento de demostración / asignadas | 9,6 % | 8,4 % |
| Acciones cualificadas (ficticias) | 12 | 11 |
| Acciones cualificadas / asignadas | 2,4 % | 2,2 % |

Son ejemplos aritméticos, no resultados experimentales. No permiten establecer significación estadística. Las tasas condicionales también comparan a personas que han decidido iniciar el vídeo; una nueva miniatura puede atraer a una composición distinta de espectadores incluso con asignación aleatoria. Por eso las métricas por sesión asignada son esenciales para valorar el tratamiento completo. Define de antemano la mejora mínima que merece la pena conseguir, la duración del experimento, la unidad de asignación y el método de análisis. Si la asignación se mantiene por visitante, analiza la incertidumbre a nivel de visitante en lugar de tratar sus sesiones repetidas como observaciones independientes. Recoge suficientes datos para evaluar el resultado principal; no detengas la prueba en cuanto aparezca un porcentaje favorable. Cuando haya pocos contactos cualificados, recurre a comentarios de compradores y trata las diferencias pequeñas de recuento como inciertas.

## Cuándo se justifica un nuevo montaje o rodaje

Si el reproductor funciona, la invitación es precisa y personas pertinentes deciden ver el vídeo, examina sus primeros instantes. Localiza el momento en que el comprador ve una tarea reconocible y su resultado. ¿Llega después de una introducción animada, una larga historia de la empresa o un recorrido innecesario por menús? Compara la apertura real con la promesa que rodea al reproductor.

Imagina que la demo de informes empieza con una introducción animada de 12 segundos y dedica otros 15 a describir la empresa. La primera pantalla útil aparece en el segundo 27. Un posible remontaje podría empezar por un resultado aprobado, situar la tarea y mostrar los pasos en orden, conservando la locución original en los puntos donde siga encajando. La [guía de estructura del guion de una demo SaaS](https://www.convrt.studio/es/blog/guion-video-demo-saas) desarrolla ese planteamiento. Verifica la nueva apertura con una versión real del producto y comprueba que sigue generando expectativas precisas.

| Hallazgo | Intervención de producción razonable más pequeña |
| --- | --- |
| El reproductor rara vez se ve o funciona | Corrige la ubicación o la carga del reproductor; conserva el vídeo |
| La portada no comunica la tarea real | Prueba otra imagen fija aprobada; conserva el vídeo |
| La apertura retrasa la demostración | Remonta con planos existentes que sigan siendo exactos |
| Una pantalla o afirmación verbal ha quedado obsoleta | Sustituye el módulo afectado cuando sea posible |
| El vídeo demuestra otro flujo de trabajo o no puede mostrar con precisión el producto actual | Define el alcance de una nueva captura o rodaje |

Un pequeño cambio de pantalla quizá pueda corregirse de forma puntual; una interacción distinta o una afirmación sin respaldo pueden requerir una revisión mayor. Utiliza la [guía para decidir entre actualizar una parte de la demo o volver a rodarla](https://www.convrt.studio/es/blog/coste-actualizar-demo-saas-parche-o-rodaje) para delimitar el material afectado. Un montaje que simplemente oculta el paso que falta no resuelve el problema. Si un producto con requisitos de seguridad no puede grabarse con datos representativos, prepara primero un entorno de demostración aprobado.

## Un briefing antes de aprobar nueva producción

Entrega a los equipos de marketing, web y producto una página compartida con la versión del vídeo, el público, el destino, las métricas observadas de exposición, inicio y progreso, el instante del primer resultado significativo, los segmentos afectados, una grabación del reproductor funcionando en móvil y el experimento propuesto. Documenta los derechos de imágenes y sonido, los archivos fuente editables disponibles según contrato y quién puede aprobar las afirmaciones sobre el producto. Utiliza datos sintéticos en cualquier captura que compartas con un colaborador de producción.

Pide presupuestos separados para los cambios de presentación, una edición breve de la apertura y una nueva grabación. Asigna un responsable a cada intervención y especifica qué métrica debe mejorar lo suficiente para justificar el siguiente paso. Conserva el vídeo original para una comparación controlada. Si el tráfico es demasiado escaso, pide a varias personas representativas de tus compradores que intenten localizar y ver la demo y expliquen qué esperaban encontrar. Trata sus observaciones como pistas cualitativas, no como un incremento medido.

El objetivo es ayudar a compradores cualificados a entender el producto y dar un paso siguiente adecuado, no simplemente aumentar el contador de reproducciones. Si la evidencia señala al vídeo, lleva el diagnóstico y el flujo de trabajo aprobado a una conversación sobre la [producción de vídeos SaaS de CONVRT Studio](https://www.convrt.studio/es/saas-video-production), para que el alcance responda al verdadero cuello de botella.
