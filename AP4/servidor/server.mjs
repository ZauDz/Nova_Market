import http from 'node:http';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const prices = { mochila: 1250, botella: 650 };
export async function createApi(dataDir) {
  await mkdir(dataDir, { recursive: true });
  const file = path.join(dataDir, 'pedidos.json');
  let orders = [];
  try { orders = JSON.parse(await readFile(file, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  let writes = Promise.resolve();

  const server = http.createServer(async (req, res) => {
    // API de laboratorio sin credenciales: permite el origen Capacitor y la app web.
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Idempotency-Key');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    const reply = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    if (req.method === 'GET' && req.url === '/api/health') return reply(200, { ok: true, app: 'Nova Market AP4' });
    if (req.method === 'GET' && req.url === '/api/orders') return reply(200, orders);
    if (req.method !== 'POST' || req.url !== '/api/orders') return reply(404, { error: 'Ruta no encontrada' });
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 16384) { reply(413, { error: 'Pedido demasiado grande' }); return; }
      }
      const order = JSON.parse(body);
      const valid = /^[a-f0-9-]{36}$/i.test(order.id ?? '') &&
        req.headers['idempotency-key'] === order.id &&
        typeof order.note === 'string' && order.note.length <= 200 &&
        Number.isFinite(Date.parse(order.createdAt)) && Array.isArray(order.items) &&
        order.items.length > 0 && order.items.length <= 2 &&
        new Set(order.items.map(i => i.productId)).size === order.items.length &&
        order.items.every(i => Object.hasOwn(prices, i.productId) && Number.isInteger(i.quantity) && i.quantity >= 1 && i.quantity <= 99);
      if (!valid) return reply(400, { error: 'Pedido inválido' });
      const canonical = { id: order.id, createdAt: order.createdAt, note: order.note, items: order.items.map(i => ({ productId: i.productId, quantity: i.quantity })) };
      const signature = JSON.stringify(canonical);
      // Serializar evita duplicados incluso con dos peticiones simultáneas.
      const operation = writes.then(async () => {
        const previous = orders.find(o => o.id === order.id);
        if (previous) return previous.signature === signature ? { status: 200, record: previous } : { status: 409, record: { error: 'ID reutilizado con otro contenido' } };
        const record = {
          ...canonical, signature,
          receipt: 'NM-' + String(orders.length + 1).padStart(5, '0'),
          receivedAt: new Date().toISOString(),
          total: order.items.reduce((sum, i) => sum + prices[i.productId] * i.quantity, 0),
        };
        const next = [...orders, record];
        await writeFile(file + '.tmp', JSON.stringify(next, null, 2), 'utf8');
        await rename(file + '.tmp', file); // El recibo se devuelve DESPUÉS de guardar.
        orders = next;
        return { status: 201, record };
      });
      writes = operation.catch(() => undefined);
      const result = await operation;
      return reply(result.status, result.record);
    } catch (error) {
      return reply(error instanceof SyntaxError ? 400 : 500, { error: 'No se pudo guardar el pedido' });
    }
  });
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = await createApi(process.env.DATA_DIR || fileURLToPath(new URL('./datos/', import.meta.url)));
  const port = Number(process.env.PORT || 8304);
  server.listen(port, '0.0.0.0', () => console.log(`API Nova Market en http://localhost:${port} · GET /api/orders`));
}
