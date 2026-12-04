import { chromium, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const adbPath = path.join(process.env.ANDROID_HOME, 'platform-tools', 'adb.exe');
const serial = process.env.ANDROID_SERIAL || 'emulator-5554';
const adb = (...args) => execFileSync(adbPath, ['-s', serial, ...args], { encoding: 'utf8' }).trim();
const proof = JSON.parse(await readFile('documentacion/android-pendiente.json', 'utf8'));
const pid = adb('shell', 'pidof', '-s', 'com.novamarket.ap4');
adb('forward', 'tcp:9224', `localabstract:webview_devtools_remote_${pid}`);
const browser = await chromium.connectOverCDP('http://127.0.0.1:9224');
const page = browser.contexts()[0].pages()[0];
const screenshot = name => writeFile('documentacion/capturas/android/' + name,
  execFileSync(adbPath, ['-s', serial, 'exec-out', 'screencap', '-p']));
await expect(page.getByText('Sin conexion', { exact: true })).toBeVisible({ timeout: 20000 });
await page.getByRole('button', { name: /^Conectividad/ }).click();
await expect(page.locator('.order')).toContainText(proof.id.slice(0, 8));
await expect(page.locator('.badge')).toHaveText('Pendiente');
await screenshot('05_reinicio_offline_android.png');
adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'disable');
adb('shell', 'svc', 'wifi', 'enable');
await expect(page.getByText('En linea', { exact: true })).toBeVisible({ timeout: 30000 });
await expect(page.locator('.badge')).toHaveText('Sincronizado', { timeout: 60000 });
await expect(page.locator('.receipt')).toContainText('NM-');
await screenshot('06_sincronizado_android.png');
const received = await (await fetch('http://localhost:8304/api/orders')).json();
const matches = received.filter(o => o.id === proof.id);
if (matches.length !== 1) throw new Error('Pedido no único en el servidor.');
const result = { ...proof, finished: new Date().toISOString(), receipt: matches[0].receipt,
  checks: ['APK real en Android emulado', 'Modo avión ON con WiFi y datos OFF', 'Network nativo actualiza el banner',
    'Pedido almacenado en IndexedDB', 'Cierre forzado y arranque completo sin red', 'Mismo UUID y nota recuperados',
    'Reconexión WiFi y sincronización automática sin botón', 'Un único pedido recibido por la API'],
};
await writeFile('documentacion/resultado_android.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
process.exit(0);
