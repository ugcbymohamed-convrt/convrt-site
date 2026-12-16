---
title: "¿Por qué Meta registra más compras de las que realmente recibe tu tienda?"
excerpt: "Separa los pedidos reales, los eventos de compra y las conversiones atribuidas para averiguar por qué el informe de Meta supera los pedidos de tu tienda."
category: Creative Strategy
status: published
author: CONVRT Studio
authorType: organization
publishedAt: 2026-12-16
translationGroup: meta-reports-more-purchases-than-orders
image: /blog/meta-reports-more-purchases-than-orders/meta-reports-more-purchases-than-orders.webp
imageAlt: "Unas manos sostienen una calculadora blanca sobre gráficos impresos en color."
ogImage: /blog/meta-reports-more-purchases-than-orders/meta-reports-more-purchases-than-orders-og.webp
related: [guia-creative-testing, clics-salientes-meta-vs-visitas-web, anuncio-meta-diferente-despues-publicar]
seoTitle: "Meta registra más compras que pedidos | CONVRT Studio"
metaDescription: "Concilia las compras de Meta con los pedidos reales antes de escalar anuncios. Revisa fechas, atribución, eventos duplicados y definiciones."
faq:
  - q: "¿Deben coincidir siempre el Administrador de anuncios y la tienda?"
    a: "No. Las diferencias de definición y fecha pueden producir discrepancias. Un exceso persistente e inexplicado tras igualar el alcance justifica una auditoría de medición."
  - q: "¿Un evento duplicado demuestra que el anuncio es malo?"
    a: "No. Indica que la medición puede ser poco fiable, no que el creativo haya fallado."
---

Tu tienda tiene ocho pedidos, pero el Administrador de anuncios muestra diecinueve compras. ¿Qué cifra debería determinar si encargas más versiones del anuncio? Un comerciante describió una discrepancia de este tipo en una comunidad sobre publicidad en Facebook. Su relato no está verificado de forma independiente y no demuestra un fallo de la plataforma ni la causa de la diferencia.

Empieza por la realidad comercial: pedidos únicos y confirmados en tu tienda o sistema de pagos. El Administrador de anuncios es un informe de medición y atribución, no un extracto bancario. Investiga la discrepancia antes de declarar ganador un creativo.

## Compara tres recuentos diferentes

| Registro | Qué representa |
|---|---|
| Pedidos de la tienda | Transacciones únicas con estado y periodo definidos |
| Eventos de compra | Señales enviadas desde la web o el servidor al conjunto de datos conectado |
| Compras atribuidas | Conversiones asignadas a anuncios según la configuración del informe |

Prepara una hoja de conciliación con el identificador de pedido, fecha y hora, estado, importe, moneda e identificadores de evento disponibles. Utiliza una zona horaria coherente y define si incluyes pedidos cancelados, reembolsados, de prueba o impagados. Excluye la información de clientes de los documentos de revisión creativa.

## Localiza dónde empieza la discrepancia

### Revisa primero el alcance del informe

Las indicaciones de Meta sobre discrepancias con informes externos destacan las zonas horarias, las ventanas de atribución y los criterios de fecha de conversión. Compara periodos, definiciones de evento y alcances equivalentes, incluida la web, cuenta y destino pertinentes. Evita comparar el total de una cuenta con los pedidos pagados de una sola tienda. Una conversión atribuida puede registrarse temporalmente de forma distinta a una transacción de la tienda.

### Comprueba la deduplicación entre navegador y servidor

Si la misma compra se envía mediante el Píxel y la API de conversiones, Meta necesita reconocer que las dos señales representan un evento. Sus indicaciones sobre la API de conversiones describen la coincidencia del nombre y el identificador del evento en integraciones directas. Pide a tu desarrollador o proveedor que revise una transacción controlada y compruebe identificadores repetidos o distintos, múltiples etiquetas, integraciones duplicadas o un evento que vuelve a dispararse al recargar la página de confirmación. Una cobertura de deduplicación alta es útil, pero no descarta todos los demás errores de configuración.

Comprueba que Purchase representa el acontecimiento comercial deseado y no un clic en el botón de pago. No desactives una integración funcional ni instales otro píxel a ciegas.

## Toma una decisión creativa basada en evidencias

Supongamos que una campaña ficticia gasta 190 GBP. Al dividir el gasto entre diecinueve compras registradas, el coste aparente por compra es de 10 GBP. Si los ocho pedidos confirmados fueran todos atribuibles a la campaña, el coste sería de 23,75 GBP. Pero los ocho pedidos de la tienda por sí solos no demuestran que todos procedan de ella. Identifica la segunda cifra como un límite ilustrativo bajo esa hipótesis, no como una atribución corregida.

Hasta completar la conciliación, evita aumentar el gasto o encargar un gran lote solo porque la métrica dudosa parezca atractiva. Conserva los identificadores de anuncios, gasto, versiones y observaciones válidas como preguntas sobre el producto en comentarios. Revisa el resultado comercial cuando el especialista en medición confirme el problema.

Utiliza la [guía de creative testing](/es/blog/guia-creative-testing) de CONVRT Studio para planificar la próxima producción con evidencias fiables y no con un resultado posiblemente inflado.

## Fuentes

- [business-auth.facebook.com/busi…](https://business-auth.facebook.com/business/tools/conversions-api)
- [business.secure.facebook.com/bu…](https://business.secure.facebook.com/business/shopping/blog/Troubleshoot-differences-in-Ads-Manager-and-third-party-reporting)
- [reddit.com/r/FacebookAds/commen…](https://www.reddit.com/r/FacebookAds/comments/1y71fof/)
