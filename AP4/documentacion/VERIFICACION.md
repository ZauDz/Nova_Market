# Verificación AP4

## Comprobado

- Instalación de `@capacitor/network@8.0.1` y `@ionic/storage@4`.
- `npm run build`: compilación de producción correcta.
- `npx cap sync`: sin errores; reconoce el plugin Network para Android.
- `npm test`: 6 pruebas aprobadas (persistencia de la cola, error de almacenamiento, reintento con ID estable, concurrencia, no envío offline e idempotencia/persistencia de API).
- Prueba de interfaz en Chrome: estado online/offline, guardado IndexedDB, restauración del pedido tras recargar, servidor inaccesible y sincronización automática al recuperarse. Detalles en `resultado_web.json`.
- AT4: PDF de una sola página A4 horizontal, con cuatro tecnologías, conclusión y referencias.

## Android

Entorno preparado: JDK 21, SDK 36, emulador Google APIs x86_64 y aceleración WHPX.
`gradlew assembleDebug` terminó con **BUILD SUCCESSFUL** y produjo un APK instalable. El primer arranque del emulador agotó 300 segundos; se reintentó con renderizado SwiftShader y Vulkan desactivado. Android terminó de arrancar, el APK se instaló con `Success` y se abrió `com.novamarket.ap4/.MainActivity`.

La prueba funcional completa de modo avión **sigue pendiente**. La automatización del WebView falló al conectar Playwright: `Browser.setDownloadBehavior: Browser context management is not supported`. Esto impidió ejecutar el guion automático; no demuestra un fallo del plugin. La secuencia se puede comprobar manualmente en el emulador abierto o en un teléfono con el APK entregado. Las capturas de `capturas/web/` son del navegador y **no** se presentan como prueba de modo avión de Android.

## Incidencias resueltas durante la preparación

- Ionic 9 exporta los componentes standalone desde `@ionic/angular`, no desde el subdirectorio de Ionic 8. Se corrigieron las importaciones y la compilación pasó.
- Las herramientas Android nuevas utilizan `android sdk install` y nombres con `/`; el antiguo envoltorio `sdkmanager` separó los identificadores con `;`. Se instalaron los paquetes con la sintaxis nueva.
- La API de laboratorio usa HTTP. El APK debug permite tráfico claro y la app utiliza `CapacitorHttp` como transporte nativo; el navegador utiliza `fetch`. Esto evita depender de contenido mixto dentro del WebView.

## Evidencia web adicional

| Archivo | Qué muestra |
|---|---|
| `capturas/web/01_en_linea_web.png` | Banner con red activa |
| `capturas/web/02_sin_conexion_web.png` | Banner offline y formulario de pedido |
| `capturas/web/03_guardado_local_web.png` | Pedido pendiente persistido |
| `capturas/web/04_servidor_no_disponible_web.png` | Red activa, API inaccesible; pedido conservado |
| `capturas/web/05_sincronizado_web.png` | Confirmación y recibo real |

La grabación personal del video y la autoevaluación de Moodle corresponden al estudiante.
