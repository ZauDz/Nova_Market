import { chromium, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Requiere emulador iniciado y APK instalado. No simula el estado de Network:
// cambia las radios del Android por ADB y observa el plugin nativo en el WebView.
const sdk = process.env.ANDROID_HOME;
if (!sdk) throw new Error('Define ANDROID_HOME.');
const adbPath = path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const serial = process.env.ANDROID_SERIAL || 'emulator-5554';
const adb = (...args) => execFileSync(adbPath, ['-s', serial, ...args], { encoding: 'utf8' }).trim();
const output = path.resolve('documentacion/capturas/android');
await mkdir(output, { recursive: true });
const screenshot = name => writeFile(path.join(output, name), execFileSync(adbPath, ['-s', serial, 'exec-out', 'screencap', '-p']));
const attach = async () => {
  const pid = adb('shell', 'pidof', '-s', 'com.novamarket.ap4');
  adb('forward', 'tcp:9224', `localabstract:webview_devtools_remote_${pid}`);
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9224');
  const page = browser.contexts()[0].pages()[0];
  if (!page) throw new Error('No hay WebView activo.');
  return { browser, page };
};
const readState = page => page.evaluate(() => new Promise((resolve, reject) => {
  const request = indexedDB.open('nova_market_ap4');
  request.onsuccess = () => {
    const db = request.result;
    const get = db.transaction('_ionickv', 'readonly').objectStore('_ionickv').get('nova.ap4.v1');
    get.onsuccess = () => { resolve(get.result); db.close(); };
    get.onerror = () => reject(get.error);
  };
}));

let { page } = await attach();
await expect(page.getByText('En linea', { exact: true })).toBeVisible({ timeout: 20000 });
await screenshot('01_en_linea_android.png');
adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'enable');
adb('shell', 'svc', 'wifi', 'disable');
adb('shell', 'svc', 'data', 'disable');
await expect(page.getByText('Sin conexion', { exact: true })).toBeVisible({ timeout: 20000 });
const airplane = adb('shell', 'settings', 'get', 'global', 'airplane_mode_on');
if (airplane !== '1') throw new Error('Modo avión no activo.');
await screenshot('02_sin_conexion_android.png');
await page.getByRole('button', { name: 'Agregar Mochila Urbana', exact: true }).click();
await page.getByRole('button', { name: 'Carrito', exact: true }).click();
await page.locator('#note').fill('Retiro mañana a las 4 · Android offline');
await screenshot('03_mensaje_offline_android.png');
await page.getByRole('button', { name: 'Guardar pedido', exact: true }).click();
await expect(page.locator('.badge').last()).toHaveText('Pendiente');
const before = await readState(page);
const pending = before.orders.find(o => o.note === 'Retiro mañana a las 4 · Android offline' && o.status === 'pending');
if (!pending) throw new Error('No se guardó el pedido offline.');
await screenshot('04_pendiente_android.png');
// Deja el cierre y reapertura para la segunda fase: el PID del WebView cambia.
await writeFile('documentacion/android-pendiente.json', JSON.stringify({
  id: pending.id, airplane, serial, date: new Date().toISOString(),
  android: adb('shell', 'getprop', 'ro.build.version.release'),
  api: adb('shell', 'getprop', 'ro.build.version.sdk'),
}, null, 2));
console.log('Pedido nativo persistido:', pending.id, '· Modo avión:', airplane);
// Desconectar CDP sin cerrar la aplicación.
process.exit(0);
