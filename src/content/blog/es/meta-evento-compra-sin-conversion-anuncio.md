---
title: "¿Por qué Meta detecta una compra pero no muestra ninguna conversión del anuncio?"
excerpt: "Diagnóstico práctico para profesionales cuyo evento de compra aparece en el Administrador de eventos, pero no en los resultados del anuncio."
category: Creative Strategy
status: published
author: CONVRT Studio
authorType: organization
publishedAt: 2026-12-16
translationGroup: meta-purchase-event-no-ad-conversion
image: /blog/meta-purchase-event-no-ad-conversion/meta-purchase-event-no-ad-conversion.webp
imageAlt: "Unas manos escriben en un portátil sobre una mesa de madera."
ogImage: /blog/meta-purchase-event-no-ad-conversion/meta-purchase-event-no-ad-conversion-og.webp
related: [guia-creative-testing, clics-salientes-meta-vs-visitas-web, comentarios-anuncios-meta-cambiar-video]
seoTitle: "Evento Purchase sin conversión en Meta | CONVRT Studio"
metaDescription: "Un evento Purchase en el Administrador de eventos no garantiza una venta atribuida. Distingue recepción, atribución y problemas de informes."
faq:
  - q: "¿Instalar la API de conversiones genera automáticamente compras atribuidas?"
    a: "No. Una mejor entrega de eventos puede contribuir a la medición, pero siguen importando la relación con el anuncio, la configuración y las restricciones de coincidencia aplicables."
  - q: "¿Puedo evaluar el creativo solo con el tiempo de visualización?"
    a: "Sirve para evaluar atención, no para demostrar compras. Úsalo junto con métricas posteriores fiables."
---

Tu desarrollador realiza un pedido de prueba y aparece el evento Purchase en el Administrador de eventos. Sin embargo, el anuncio que acabas de lanzar sigue mostrando cero compras. Es tentador concluir que la medición está rota o que el vídeo no vende. Ninguna de las dos conclusiones se desprende por sí sola de esa observación.

El primer informe indica que se ha recibido una señal. El segundo se refiere a si el sistema de informes puede atribuir una conversión a un anuncio. Trátalos como cuestiones separadas y distingue una prueba técnica satisfactoria de un resultado real de campaña.

## Revisa tres puntos de control

| Punto | Evidencia que debes recopilar |
|---|---|
| Recepción | Conjunto de datos, nombre de evento, fecha y estado de prueba o real correctos |
| Atribución | Interacción publicitaria elegible, ventana de informe y datos de coincidencia permitidos |
| Visualización | Cuenta, campaña, fechas, filtros y columna de conversión correctos |

Pide al responsable de medición que documente una transacción real o una prueba autorizada. Confirma que el evento se envía al destino correcto y corresponde a la compra prevista. Comprueba advertencias y duplicados, pero no confundas un evento de prueba visible con una conversión de pago demostrada.

## Por qué un evento recibido puede no aparecer en un anuncio

### No hay una relación publicitaria elegible

Un visitante orgánico, un probador interno o un cliente recurrente puede comprar sin una interacción publicitaria elegible. Incluso si alguien ha visto un anuncio, importan las reglas de atribución y los datos de coincidencia disponibles. La documentación para desarrolladores de Meta distingue la atribución por clic y visualización empleada para optimizar la entrega de la configuración de informes; las opciones disponibles pueden depender del objetivo. Confirma las que utiliza tu cuenta en vez de asumir un valor predeterminado universal.

### Alcance o configuración del informe

La fecha, zona horaria, columna, cuenta o filtro de campaña podrían ser distintos. El destino de conversión y el evento configurado también deben ser adecuados para la campaña. Deja margen para el procesamiento del informe y compara periodos equivalentes. Las indicaciones de Meta sobre discrepancias abordan la alineación de ventanas y criterios de fecha. Pide a tu comprador de medios que documente las diferencias, en lugar de cambiar objetivos para forzar una cifra en una columna.

### Problemas de coincidencia o implementación

Un evento puede llegar al conjunto de datos sin suficiente información permitida para establecer una coincidencia fiable. Revisa el diagnóstico de integración con el desarrollador y cumple los requisitos aplicables de privacidad y consentimiento. Nunca eludas el consentimiento ni añadas identificadores no declarados para completar aparentemente los informes. Comprueba si la compra es real o de prueba, si la campaña está conectada al mismo conjunto de datos y si la integración gestiona correctamente las señales del navegador y servidor.

## Decide qué comunicar al equipo de producción

Imagina un anuncio ficticio nuevo con 60 GBP de gasto, veinte visitas a la web y cero compras atribuidas. Un pedido interno de prueba no relacionado llega al Administrador de eventos. La prueba confirma parte del recorrido de la señal, pero no que el anuncio haya generado una venta. Del mismo modo, unas pocas visitas no bastan por sí solas para diagnosticar un mensaje débil.

Conserva los identificadores del vídeo y variantes, documenta la entrega y marca la métrica de compra como pendiente hasta que el responsable de medición investigue. Si la medición es fiable y el tráfico cualificado no compra, examina conjuntamente oferta, página y creativo. No encargues un nuevo rodaje solo para arreglar informes.

Para planificar nuevas variantes, consulta la [guía de creative testing](/es/blog/guia-creative-testing) de CONVRT Studio cuando hayas aclarado el problema del informe.

## Fuentes

- [business-auth.facebook.com/busi…](https://business-auth.facebook.com/business/tools/conversions-api)
- [business.secure.facebook.com/bu…](https://business.secure.facebook.com/business/shopping/blog/Troubleshoot-differences-in-Ads-Manager-and-third-party-reporting)
- [developers.secure.facebook.com/…](https://developers.secure.facebook.com/docs/graph-api/reference/adcampaigngroup/)
