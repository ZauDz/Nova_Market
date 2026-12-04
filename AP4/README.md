# Nova Market · AP4 · Semana 4

**Zaury Díaz · entrega individual.** Ionic 9 + Angular 22 + Capacitor 8.

Consulta el catálogo, modifica el carrito y guarda pedidos con o sin red. El banner utiliza `@capacitor/network`; los datos se conservan con `@ionic/storage` / IndexedDB. La API incluida confirma pedidos y evita duplicados.

## Iniciar en Windows

**Acceso rápido:** doble clic en `ABRIR_NOVA_MARKET.cmd`. Abre la API y la app web. Para grabar en el emulador preparado en este equipo, usa `..\Video_AP4_Diaz_Zaury\ABRIR_EMULADOR.cmd`.

Requiere Node.js compatible con Angular 22 (el proyecto se verificó con Node 26).

```powershell
npm ci
npm run api
```

Deja la API abierta. En otra terminal:

```powershell
npm start
```

Abre http://localhost:8104. La API está en http://localhost:8304; `/api/orders` muestra los pedidos recibidos. `Iniciar-API.cmd` y `Iniciar-Web.cmd` facilitan estos pasos.

## Ejecutar en Android — prueba requerida por AP4

Requiere JDK 21, Android SDK 36 y Android Studio/ADB.

```powershell
npm run android:sync
npx cap open android
```

El proyecto Android ya está creado; **no repitas `cap add android`**. En Android Studio selecciona un emulador o teléfono USB y pulsa Run. Se instala el contenido de `www` dentro del APK; no se usa una URL de live reload para la entrega offline.

- **Emulador:** la API predeterminada es `http://10.0.2.2:8304`.
- **Teléfono real:** misma WiFi que el PC. Conectividad → Configurar servidor → `http://IP_DEL_PC:8304` (consulta `ipconfig`). Permite Node en redes privadas si Windows pregunta.
- Alternativa por USB: `adb reverse tcp:8304 tcp:8304` y configura `http://localhost:8304` en la app.
- El PC debe mantener la API encendida. El modo avión se activa en el **Android de prueba**, no en el PC.
- Al activar modo avión, apaga WiFi también si Android la conserva encendida.
- Usa una versión reciente de Android System WebView compatible con Angular 22.

## Qué demostrar

1. Con WiFi: banner “En linea”.
2. Modo avión + WiFi apagada: “Sin conexion” y mensaje de guardado local.
3. Agregar una mochila, abrir Carrito, escribir una nota y pulsar Guardar pedido.
4. En Conectividad: pedido “Pendiente”. Cerrar y reabrir la app conservando modo avión para comprobar persistencia.
5. Desactivar modo avión y recuperar WiFi: sincronización automática. Debe aparecer un recibo `NM-...` y el pedido en `/api/orders`.

## Entregables

- `detector_red/`: servicio, banner y capturas de red.
- `modo_offline/`: persistencia, cola, sincronización y capturas.
- `documentacion/`: diagrama, cuatro párrafos de diseño, preparación HEI, resultados y capturas.
- `servidor/`: API real de demostración con persistencia a disco.
- `android/`: proyecto nativo y permisos.
- `ENLACE_GITHUB.txt`: ubicación del código completo.
- `pruebas/`: pruebas de pérdida de conexión, persistencia e idempotencia.

Las indicaciones de grabación están **fuera de este proyecto**, en `../Video_AP4_Diaz_Zaury/`. AT4 está en `../AT4_Diaz_Zaury/`.

## Comprobaciones

```powershell
npm test
npm run build
npx cap sync
```

Prueba web adicional (con API en 8304 y preview o `npm start` en 8104):

```powershell
node pruebas/web-e2e.mjs
```

La prueba web usa Chrome instalado y simula desconexión de navegador. No sustituye la prueba de modo avión del APK; consulta `documentacion/VERIFICACION.md`.

## Alcance

El catálogo es local y de práctica, no consulta existencias en tiempo real. La API de laboratorio no realiza cobros. HTTP está habilitado solo en `android/app/src/debug/AndroidManifest.xml`; en producción se debe configurar un servidor HTTPS. “En linea” indica red activa, no garantía de acceso al servidor.
