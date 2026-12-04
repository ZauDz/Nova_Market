import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const output = path.resolve('documentacion/capturas/web');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const readState = () => page.evaluate(() => new Promise((resolve, reject) => {
  const request = indexedDB.open('nova_market_ap4');
  request.onsuccess = () => {
    const db = request.result;
    const get = db.transaction('_ionickv', 'readonly').objectStore('_ionickv').get('nova.ap4.v1');
    get.onsuccess = () => { resolve(get.result); db.close(); };
    get.onerror = () => reject(get.error);
  };
  request.onerror = () => reject(request.error);
}));
try {
  await page.goto('http://localhost:8104');
  await expect(page.getByText('En linea', { exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(output, '01_en_linea_web.png') });
  await context.setOffline(true);
  await expect(page.getByText('Sin conexion', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Agregar Mochila Urbana', exact: true }).click();
  await page.getByRole('button', { name: 'Carrito', exact: true }).click();
  await page.locator('#note').fill('Retiro mañana · prueba web offline');
  await page.screenshot({ path: path.join(output, '02_sin_conexion_web.png') });
  await page.getByRole('button', { name: 'Guardar pedido', exact: true }).click();
  await expect(page.locator('.badge')).toHaveText('Pendiente');
  await page.screenshot({ path: path.join(output, '03_guardado_local_web.png') });
  const pending = await readState();
  const id = pending.orders[0].id;
  if (pending.cart.length || pending.orders[0].status !== 'pending') throw new Error('No persistió el pedido.');
  // Permite recargar los recursos web, pero mantiene la API inaccesible.
  await context.route('**/api/**', route => route.abort());
  await context.setOffline(false);
  await page.reload();
  await page.getByRole('button', { name: 'Conectividad 1', exact: true }).click();
  await expect(page.locator('.badge')).toHaveText('Pendiente');
  await expect(page.locator('.server-status')).toContainText('No disponible', { timeout: 10000 });
  const restored = await readState();
  if (restored.orders[0].id !== id) throw new Error('El ID cambió al reiniciar.');
  await page.screenshot({ path: path.join(output, '04_servidor_no_disponible_web.png') });
  // Sin pulsar sincronizar: el temporizador debe recuperarse aunque la red no cambie.
  await context.unroute('**/api/**');
  await expect(page.locator('.badge')).toHaveText('Sincronizado', { timeout: 35000 });
  await expect(page.locator('.receipt')).toContainText('NM-');
  await page.screenshot({ path: path.join(output, '05_sincronizado_web.png') });
  const serverOrders = await (await fetch('http://localhost:8304/api/orders')).json();
  if (serverOrders.filter(o => o.id === id).length !== 1) throw new Error('Servidor: duplicado o pedido perdido.');
  if (errors.length) throw new Error(errors.join('\n'));
  const result = { platform: 'Chrome / emulación de desconexión web, NO modo avión Android', date: new Date().toISOString(), id,
    checks: ['Network banner online/offline', 'IndexedDB persistence', 'Pending restored after reload', 'API unreachable is not sync success', 'Automatic retry without manual click', 'Exactly one server receipt'], errors };
  await writeFile('documentacion/resultado_web.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
