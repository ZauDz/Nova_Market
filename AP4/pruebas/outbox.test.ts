import { describe, it, expect, vi } from 'vitest';
import { Outbox, KeyValueStore } from '../modo_offline/outbox';
import type { LocalState, Order } from '../modo_offline/catalog';

function storage() {
  let saved: LocalState | null = null;
  return {
    get: vi.fn(async () => structuredClone(saved)),
    set: vi.fn(async (_: string, state: LocalState) => { saved = structuredClone(state); }),
  } satisfies KeyValueStore;
}
const ack = (order: Order) => ({ id: order.id, receipt: 'NM-00001', receivedAt: new Date().toISOString(), total: order.total });

describe('Cola offline durable', () => {
  it('recupera carrito y pedido pendiente al crear otra instancia (reinicio)', async () => {
    const db = storage();
    const first = new Outbox(db, 'http://localhost:8304');
    await first.init();
    await first.setQuantity('mochila', 2);
    const restart = new Outbox(db, 'http://localhost:8304');
    await restart.init();
    expect(restart.state.cart[0].quantity).toBe(2);
    const id = await restart.enqueue('Retirar mañana');
    const again = new Outbox(db, 'http://localhost:8304');
    await again.init();
    expect(again.state.cart).toEqual([]);
    expect(again.state.orders[0]).toMatchObject({ id, total: 2500, status: 'pending', note: 'Retirar mañana' });
  });

  it('no vacía el carrito ni confirma el guardado si falla IndexedDB', async () => {
    const db = storage();
    const box = new Outbox(db, 'http://localhost:8304');
    await box.init();
    await box.setQuantity('botella', 1);
    db.set.mockRejectedValueOnce(new Error('QuotaExceededError'));
    await expect(box.enqueue('')).rejects.toThrow('QuotaExceededError');
    expect(box.state.cart).toHaveLength(1);
    expect(box.state.orders).toHaveLength(0);
    await box.enqueue('');
    expect(box.state.orders).toHaveLength(1);
  });

  it('conserva el ID tras fallo de red y exige un recibo válido', async () => {
    const box = new Outbox(storage(), 'http://localhost:8304');
    await box.init();
    await box.setQuantity('botella', 1);
    const id = await box.enqueue('');
    await expect(box.sync(async () => { throw new Error('Timeout'); }, () => true)).rejects.toThrow();
    expect(box.state.orders[0].status).toBe('pending');
    await expect(box.sync(async o => ({ ...ack(o), id: 'incorrecto' }), () => true)).rejects.toThrow();
    await box.sync(async o => ack(o), () => true);
    expect(box.state.orders[0]).toMatchObject({ id, status: 'synced', receipt: 'NM-00001' });
  });

  it('evita envíos simultáneos y conserva nuevos pedidos creados durante la sincronización', async () => {
    const box = new Outbox(storage(), 'http://localhost:8304');
    await box.init();
    await box.setQuantity('mochila', 1);
    await box.enqueue('Primero');
    let release!: () => void;
    const gate = new Promise<void>(resolve => release = resolve);
    const send = vi.fn(async (o: Order) => { await gate; return ack(o); });
    const run1 = box.sync(send, () => true);
    const run2 = box.sync(send, () => true);
    await box.setQuantity('botella', 2);
    await box.enqueue('Segundo');
    release();
    await Promise.all([run1, run2]);
    expect(send).toHaveBeenCalledTimes(2);
    expect(box.state.orders.map(o => o.status)).toEqual(['synced', 'synced']);
  });

  it('no envía mientras no haya conexión', async () => {
    const box = new Outbox(storage(), 'http://localhost:8304');
    await box.init();
    await box.setQuantity('botella', 1);
    await box.enqueue('');
    const send = vi.fn(async (o: Order) => ack(o));
    await box.sync(send, () => false);
    expect(send).not.toHaveBeenCalled();
    expect(box.state.orders[0].status).toBe('pending');
  });
});
