// Puente mínimo al WebView del teléfono por DevTools (CDP) para inspeccionar el DOM.
// Uso:  node cdp.mjs "expresion javascript"
// Requiere: adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>
const port = Number(process.env.CDP_PORT || 9333);
const expression = process.argv.slice(2).join(' ');
if (!expression) {
  console.error('Falta la expresión a evaluar.');
  process.exit(1);
}

const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find((t) => t.type === 'page');
if (!page) {
  console.error('No hay página inspeccionable:', JSON.stringify(targets));
  process.exit(1);
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = (event) => reject(new Error('No se pudo abrir el WebSocket: ' + (event?.message || '')));
});

let seq = 0;
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => reject(new Error('Sin respuesta de ' + method)), 20000);
    const onMessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.id !== id) return;
      clearTimeout(timer);
      ws.removeEventListener('message', onMessage);
      resolve(data);
    };
    ws.addEventListener('message', onMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });

const response = await send('Runtime.evaluate', {
  expression,
  awaitPromise: true,
  returnByValue: true,
  allowUnsafeEvalBlockedByCSP: true,
});

if (response.error) {
  console.error(JSON.stringify(response.error, null, 2));
  process.exitCode = 1;
} else if (response.result?.exceptionDetails) {
  console.error(
    JSON.stringify(
      response.result.exceptionDetails.exception?.description ?? response.result.exceptionDetails,
      null,
      2,
    ),
  );
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(response.result?.result?.value ?? null, null, 2));
}

ws.close();
