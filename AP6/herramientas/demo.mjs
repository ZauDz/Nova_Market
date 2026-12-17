// Recorrido guiado de la app en el teléfono para grabar el video de la Unidad VI (~2:10).
// Se conecta al WebView por DevTools y pulsa los controles reales de la interfaz.
// Uso: node demo.mjs   (requiere adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>)
const port = Number(process.env.CDP_PORT || 9333);
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find((t) => t.type === 'page');
if (!page) throw new Error('No hay WebView inspeccionable');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = () => reject(new Error('WebSocket rechazado'));
});

let seq = 0;
const pending = new Map();
ws.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  const entry = pending.get(data.id);
  if (!entry) return;
  pending.delete(data.id);
  entry(data);
});

const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });

const evaluar = async (expression) => {
  const response = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (response.result?.exceptionDetails) {
    throw new Error(response.result.exceptionDetails.exception?.description ?? 'Error en la página');
  }
  return response.result?.result?.value;
};

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const marcar = (texto) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${texto}`);

const clic = (patron) =>
  evaluar(`(() => {
    const rx = new RegExp(${JSON.stringify(patron)}, 'i');
    const boton = [...document.querySelectorAll('button')].find((b) => rx.test(b.textContent.replace(/\\s+/g, ' ').trim()));
    if (!boton) return 'NO_ENCONTRADO';
    boton.click();
    return 'OK';
  })()`);

const desplazar = (y) =>
  evaluar(`(() => {
    const s = document.querySelector('ion-content').shadowRoot.querySelector('.inner-scroll');
    s.scrollTop = ${y};
    return s.scrollTop;
  })()`);

const ajustarPunto = (deltaLat) =>
  evaluar(`(() => {
    const lat = document.querySelector('#zona-lat');
    const lng = document.querySelector('#zona-lng');
    const valorLat = Number(lat.value) + ${deltaLat};
    lat.value = valorLat.toFixed(6);
    lat.dispatchEvent(new Event('input', { bubbles: true }));
    lng.dispatchEvent(new Event('input', { bubbles: true }));
    return lat.value + ',' + lng.value;
  })()`);

// 1. Catálogo
await desplazar(0);
await clic('^Catálogo$');
marcar('catálogo');
await esperar(7000);

// 2. Ubicación y lectura puntual
await clic('^Ubicación$');
marcar('pestaña ubicación');
await esperar(2500);
await clic('Obtener mi ubicación');
marcar('leyendo GPS');
await esperar(10000);

// 3. Mapa
await desplazar(600);
marcar('mapa');
await esperar(7000);
await clic('Centrar mapa');
await esperar(4000);

// 4. Rastreo continuo
await desplazar(0);
await clic('Iniciar rastreo');
marcar('rastreo activo');
await esperar(18000);
await desplazar(600);
marcar('mapa durante el rastreo');
await esperar(8000);

// 5. Geofencing: punto actual y radio 30 m
await desplazar(1000);
await clic('Usar mi ubicación como punto de retiro');
await esperar(1500);
await evaluar(`(() => {
  const r = document.querySelector('#radio');
  r.value = '30';
  r.dispatchEvent(new Event('input', { bubbles: true }));
  return r.value;
})()`);
marcar('zona en la posición actual');
await esperar(6000);

// 6. Fuera de la zona desplazando el perímetro
await ajustarPunto(0.0036);
marcar('perímetro desplazado');
await clic('Aplicar coordenadas del punto');
await esperar(6000);
await desplazar(1230);
marcar('historial de la zona');
await esperar(6000);

// 7. Volver a dentro
await desplazar(1000);
await clic('Usar mi ubicación como punto de retiro');
marcar('zona restaurada');
await esperar(6000);

// 8. Detener rastreo y mostrar el carrito con la distancia
await desplazar(0);
await clic('Detener rastreo');
await esperar(3000);
await clic('^Carrito');
marcar('carrito con distancia');
await esperar(8000);

// 9. Sensores
await clic('^Sensores$');
marcar('pestaña sensores');
await esperar(3000);
await clic('Iniciar sensor');
marcar('sensor activo (agitar el teléfono)');
await esperar(20000);
await clic('Detener sensor');
marcar('sensor detenido');
await esperar(4000);

// 10. Cierre en el catálogo
await clic('^Catálogo$');
marcar('fin');
await esperar(5000);

ws.close();
console.log('RECORRIDO TERMINADO');
