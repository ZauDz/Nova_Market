# Nova Market · Unidad VI · AP6

Aplicación Ionic 9 + Angular 22 + Capacitor 8 que incorpora **servicios de localización
y sensores** al proyecto Nova Market: GPS real, mapa Leaflet/OpenStreetMap, rastreo
continuo, geofencing por radio y acelerómetro.

## Qué demuestra

- Lectura real de latitud, longitud, precisión, altitud, rumbo y velocidad con
  `@capacitor/geolocation`.
- Mapa con marcador del usuario, círculo de precisión y perímetro de retiro
  dibujados con **Leaflet 1.9 + OpenStreetMap**.
- Rastreo continuo con `watchPosition()` y liberación del observador con `clearWatch()`.
- Permisos de ubicación: estados `prompt`, `granted` y `denied`, con instrucciones
  para recuperar el acceso desde Ajustes de Android.
- Errores diferenciados para **permiso denegado**, **ubicación desactivada o sin
  señal** y **tiempo de espera agotado**.
- **Geofencing** calculado con la fórmula de Haversine, con radio configurable y
  margen según la precisión del GPS (dentro / fuera / borde sin confirmar).
- **Acelerómetro** con `@capacitor/motion`: ejes X/Y/Z, magnitud, pico, muestras y
  detección de movimiento.

La aplicación no inventa coordenadas ni lecturas de sensores. La vista web puede
aproximar la ubicación mediante el navegador; la evidencia de la actividad se toma
en el teléfono Android con el APK instalado.

## Empezar en el teléfono

1. Instala `../Entrega_Semana6/NovaMarket_AP6.apk` en el Android.
2. Abre **Nova Market VI** y acepta el permiso de ubicación cuando Android lo solicite.
3. Activa la ubicación del sistema y, para el mapa, una conexión a internet.
4. Pestaña **Ubicación** → *Obtener mi ubicación*.
5. *Iniciar rastreo* y camina unos metros: las coordenadas y el marcador cambian.
6. *Usar mi ubicación como punto de retiro*, radio de 30 m, y camina fuera del
   círculo para ver el cambio de estado.
7. Pestaña **Sensores** → *Iniciar sensor* y mueve el teléfono.

El APK usa la identidad `com.novamarket.ap6`, nombre **Nova Market VI**, Android
mínimo 7.0 / API 24. La compilación web apunta a Chrome/WebView 119 o superior.

## Proyecto y vista web

`ABRIR_NOVA_MARKET.cmd` abre la vista web en <http://localhost:8106>.

```powershell
npm install
npm start
```

La vista web sirve para revisar el diseño y la lógica de la interfaz; **no sustituye
la prueba de GPS y sensores en el dispositivo**.

Compilar Android: `Compilar-Android.ps1`. Requiere Node compatible con Angular 22,
JDK 21 con `javac` y SDK Android 36. El script ejecuta build web, `cap sync` y
`assembleDebug`.

## Estructura de la Unidad VI

- `ubicacion/geo.ts`: Haversine, clasificación del geofencing, formato de
  coordenadas y mensajes de error. Sin dependencias, probado con Vitest.
- `ubicacion/geolocation.service.ts`: permisos, lectura puntual, `watchPosition()`,
  `clearWatch()`, timeout propio y traducción de errores.
- `ubicacion/motion.service.ts`: acelerómetro, magnitud, pico y detección de
  movimiento; informa si el sensor no entrega datos.
- `ubicacion/mapa.component.ts`: inicialización de Leaflet, marcador del usuario,
  círculo de precisión y perímetro de retiro.
- `src/app/app.component.*`: catálogo, carrito y las pantallas **Ubicación** y
  **Sensores**.
- `modo_offline/` y `detector_red/`: persistencia del carrito y aviso de red
  heredados de las unidades anteriores.

## Comprobaciones reproducibles

```powershell
npm test           # 16 pruebas de Haversine, geofencing, errores y formato
npm run build      # compilación de producción
npm run android:sync
cd android
.\gradlew.bat assembleDebug
```

Las pruebas automatizadas verifican la lógica; no se presentan como evidencia de
GPS ni de sensores. La evidencia física se documenta con capturas del teléfono y
el video de funcionamiento.

## Permisos Android

`android/app/src/main/AndroidManifest.xml` declara:

- `ACCESS_FINE_LOCATION` y `ACCESS_COARSE_LOCATION`, solicitados en tiempo de
  ejecución por el plugin.
- `INTERNET`, necesario para los mosaicos de OpenStreetMap.
- GPS y acelerómetro como hardware **no obligatorio**, para que la app pueda
  informar cuando el equipo no los tiene.

## Estado de entrega

El informe Word/PDF, las capturas reales, el APK y el ZIP se preparan en
`../Entrega_Semana6/`. Las diez capturas tomadas en el teléfono están en
`documentacion/capturas/`.

El video de funcionamiento (2 min 06 s, grabado en el Redmi Note 9 Pro) está en
este repositorio:

- Reproducción directa: <https://cdn.jsdelivr.net/gh/ZauDz/Nova_Market@main/AP6/Video/NovaMarket_AP6_demo.mp4>
- Archivo en GitHub: <https://github.com/ZauDz/Nova_Market/blob/main/AP6/Video/NovaMarket_AP6_demo.mp4>

Las instrucciones de grabación están fuera del proyecto, en
`../Video_AP6_Diaz_Zaury/GUIA_DE_GRABACION.md`.
