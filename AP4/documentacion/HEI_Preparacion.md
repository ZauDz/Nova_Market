# HEI · Preparación de la Semana 4

## Plugin y ejemplo aplicado

```bash
npm install @capacitor/network@8 @ionic/storage@4
npm run build
npx cap sync
```

Se utiliza Network 8 para mantener compatibilidad con Capacitor 8 del proyecto. La instalación, compilación y sincronización se ejecutaron; los resultados de las pruebas están en `VERIFICACION.md`.

- `Network.getStatus()` devuelve **una lectura del estado actual**. Útil al abrir la aplicación.
- `Network.addListener('networkStatusChange', ...)` **recibe los cambios posteriores en tiempo real**. Útil al activar/desactivar modo avión.
- Ambos alimentan el mismo banner. La implementación completa está en `detector_red/network.service.ts`.

```ts
const listener = await Network.addListener('networkStatusChange', status => {
  texto = status.connected ? 'En linea' : 'Sin conexion';
});
const status = await Network.getStatus();
texto = status.connected ? 'En linea' : 'Sin conexion';
// Al liberar el componente/servicio: await listener.remove();
```

El servicio real registra primero el listener y evita que una consulta inicial atrasada sobrescriba un evento más reciente.

## Offline-first: dos ventajas y una desventaja

1. **Continuidad:** un cliente puede preparar su pedido cuando se cae la conexión en Mao.
2. **Respuesta rápida y persistencia:** consulta el catálogo incluido y guarda localmente sin esperar al servidor; el pedido sobrevive a un cierre normal.
3. **Desventaja:** hace falta resolver sincronización, reintentos y posibles datos desactualizados. Un pedido local todavía no implica aceptación del comercio ni disponibilidad de inventario.

**Caso crítico en Nova Market:** durante un corte de internet, un cliente ya eligió una mochila y escribió su hora de retiro. Debe conservar su selección y nota para enviarlas al regresar WiFi, sin repetir la compra ni duplicar pedidos.

## Permisos Android

Android declara capacidades de la aplicación en `AndroidManifest.xml` para controlar el acceso a recursos del sistema y proteger información del usuario.

| Permiso | Uso en esta práctica |
|---|---|
| `INTERNET` | Comunicarse con la API. Permiso normal, no pide diálogo en ejecución. |
| `ACCESS_NETWORK_STATE` | Consultar conectividad y detectar cambios. Permiso normal. |
| `ACCESS_WIFI_STATE` | Sería pertinente para APIs que leen propiedades WiFi; no es necesario para este detector de conectividad. |
| `NEARBY_WIFI_DEVICES` / ubicación | Algunas operaciones de descubrimiento, conexión y escaneo WiFi los requieren según versión/API. Esta app no escanea SSID ni BSSID. |

Se declaran explícitamente solo `INTERNET` y `ACCESS_NETWORK_STATE`. Network no administra redes WiFi ni activa el modo avión: observa el estado informado por Android. Una WiFi sin salida a internet puede seguir apareciendo conectada; la app conserva la cola si la API no responde.

## Recursos

- Capacitor Network: https://capacitorjs.com/docs/v8/apis/network
- Ionic Storage: https://github.com/ionic-team/ionic-storage
- Android, permisos de red: https://developer.android.com/develop/connectivity/network-ops/connecting
- Android, permisos WiFi: https://developer.android.com/develop/connectivity/wifi/wifi-permissions

La guía de la asignatura y los enlaces exactos de sus dos videos no se adjuntaron a la conversación. Estas respuestas se basan en documentación técnica oficial y en el código implementado; no se declara haber visto esos videos ni leído el archivo docente.
