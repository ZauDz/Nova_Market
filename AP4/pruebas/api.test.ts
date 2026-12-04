import { it, expect } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// @ts-expect-error API Node de laboratorio escrita en JavaScript.
import { createApi } from '../servidor/server.mjs';

it('servidor: idempotencia concurrente, persistencia tras reinicio y rechazo de contenido conflictivo', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'nova-ap4-test-'));
  let server = await createApi(dir);
  const listen = async () => {
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${server.address().port}`;
  };
  let url = await listen();
  const order = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), note: 'Prueba', items: [{ productId: 'mochila', quantity: 2 }] };
  const send = (body = order) => fetch(url + '/api/orders', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': order.id }, body: JSON.stringify(body),
  });
  try {
    const responses = await Promise.all([send(), send()]);
    const records = await Promise.all(responses.map(r => r.json()));
    expect(responses.map(r => r.status).sort()).toEqual([200, 201]);
    expect(records[0].receipt).toBe(records[1].receipt);
    expect(records[0].total).toBe(2500);
    await new Promise<void>(resolve => server.close(resolve));
    server = await createApi(dir);
    url = await listen();
    const retry = await send();
    expect(retry.status).toBe(200);
    expect((await (await fetch(url + '/api/orders')).json()).length).toBe(1);
    expect((await send({ ...order, note: 'Contenido distinto' })).status).toBe(409);
    expect((await send({ ...order, items: [{ productId: 'mochila', quantity: -1 }] })).status).toBe(400);
  } finally {
    await new Promise<void>(resolve => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
});
