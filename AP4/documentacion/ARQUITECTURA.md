# AP4 · Decisiones de diseño

**1. Detección reactiva.** Nova Market utiliza Ionic + Angular + Capacitor. `detector_red/network.service.ts` registra `Network.addListener('networkStatusChange', ...)` antes de consultar `Network.getStatus()`: la primera API escucha cambios y la segunda obtiene el estado inicial. El servicio también consulta al regresar del segundo plano y elimina sus propios listeners al destruirse. El banner comparte el estado mediante signals y muestra “En linea” o “Sin conexion”. El tipo de conexión (WiFi/datos) no demuestra que el servidor sea accesible; por eso la pantalla Conectividad presenta por separado el resultado de `/api/health`.

**2. Guardado primero local.** `modo_offline/offline.service.ts` abre una única instancia de `@ionic/storage` con IndexedDB. El catálogo y las imágenes SVG se empaquetan dentro del APK; así incluso el primer arranque en modo avión permite consultar productos. El carrito, la nota y los pedidos pendientes se conservan entre cierres de la aplicación. `outbox.ts` serializa las escrituras y guarda el nuevo pedido y el carrito vacío en un mismo registro. Si IndexedDB falla, la interfaz informa el error y conserva el carrito; no afirma que un dato se guardó antes de persistirlo.

**3. Sincronización verificable.** Al detectar red, al iniciar o al volver al primer plano se intenta enviar la cola a la API Node incluida en `servidor/`. Cada pedido tiene un UUID estable que se envía como clave de idempotencia. La API valida el pedido, calcula el total y lo persiste en `servidor/datos/pedidos.json` antes de devolver un recibo. La app solo marca “Sincronizado” si recibe una confirmación válida con el mismo ID y total. Si se pierde la respuesta después del guardado remoto, el reintento obtiene el mismo recibo y no crea otro pedido. No se sustituye la sincronización por un cambio de etiqueta local.

**4. Recuperación y límites del laboratorio.** Una sola ejecución procesa la cola; nuevos pedidos se conservan durante el envío. Si el servidor falla aunque exista WiFi, se reintenta automáticamente con esperas crecientes de 2 a 30 segundos y un tiempo máximo de 7 segundos por petición. El proyecto demuestra pedidos de práctica, sin cobros ni reserva real de existencias; su catálogo es una semilla local. El APK debug permite HTTP para la API en la red local; una publicación usaría HTTPS, autenticación y reglas de inventario. La persistencia corresponde al dispositivo: desinstalar o borrar sus datos elimina el almacenamiento.

## Ubicación del código y evidencias

| Entregable | Código utilizado por la app |
|---|---|
| Detector | `detector_red/network.service.ts`, `network-banner.component.ts` |
| Offline y sincronización | `modo_offline/offline.service.ts`, `outbox.ts`, `catalog.ts` |
| Interfaz | `src/app/app.component.ts`, `.html`, `src/global.scss` |
| API receptora | `servidor/server.mjs` |
| Flujo | `documentacion/flujo.svg` y `flujo.mmd` |
| Resultados | `documentacion/VERIFICACION.md` y `resultado_*.json` |

Los módulos entregados en `/detector_red` y `/modo_offline` son el código que la app importa, no copias aisladas.
