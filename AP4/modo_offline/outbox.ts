import { Acknowledgement, CATALOG, LocalState, Order, total } from './catalog';

export interface KeyValueStore {
  get(key: string): Promise<LocalState | null>;
  set(key: string, value: LocalState): Promise<unknown>;
}
export const STATE_KEY = 'nova.ap4.v1';

/** Cola durable. Las escrituras serializadas evitan perder pedidos durante un envío. */
export class Outbox {
  state: LocalState;
  private writes: Promise<unknown> = Promise.resolve();
  private sending?: Promise<number>;

  constructor(private storage: KeyValueStore, defaultUrl: string,
              private changed: (state: LocalState) => void = () => {}) {
    this.state = { version: 1, cart: [], orders: [], apiUrl: defaultUrl };
  }

  async init() {
    const saved = await this.storage.get(STATE_KEY);
    if (saved) {
      if (saved.version !== 1 || !Array.isArray(saved.cart) || !Array.isArray(saved.orders))
        throw new Error('El almacenamiento local no tiene el formato esperado.');
      this.state = saved;
    } else {
      await this.storage.set(STATE_KEY, this.state);
    }
    this.changed(this.state);
  }

  private commit(mutate: (draft: LocalState) => void): Promise<void> {
    const operation = this.writes.then(async () => {
      const draft = structuredClone(this.state);
      mutate(draft);
      // Publicamos y vaciamos el carrito SOLO después de persistir correctamente.
      await this.storage.set(STATE_KEY, draft);
      this.state = draft;
      this.changed(this.state);
    });
    this.writes = operation.catch(() => undefined);
    return operation;
  }

  setQuantity(productId: string, quantity: number) {
    if (!CATALOG.some(p => p.id === productId) || !Number.isInteger(quantity) || quantity < 0 || quantity > 99)
      return Promise.reject(new Error('Cantidad inválida (0 a 99).'));
    return this.commit(draft => {
      draft.cart = draft.cart.filter(line => line.productId !== productId);
      if (quantity) draft.cart.push({ productId, quantity });
    });
  }

  setApiUrl(value: string) {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/')
      throw new Error('Usa solo el origen de la API, por ejemplo http://192.168.1.5:8304');
    return this.commit(draft => { draft.apiUrl = url.origin; });
  }

  async enqueue(note: string): Promise<string> {
    const id = crypto.randomUUID();
    await this.commit(draft => {
      if (!draft.cart.length) throw new Error('Agrega un producto al carrito.');
      if (note.trim().length > 200) throw new Error('La nota admite hasta 200 caracteres.');
      draft.orders.push({
        id, createdAt: new Date().toISOString(), items: draft.cart,
        note: note.trim(), total: total(draft.cart), status: 'pending',
      });
      draft.cart = []; // Mismo registro IndexedDB: pedido y vaciado son atómicos.
    });
    return id;
  }

  sync(send: (order: Order, url: string) => Promise<Acknowledgement>,
       connected: () => boolean): Promise<number> {
    // Varios eventos de red comparten una única ejecución.
    if (this.sending) return this.sending;
    this.sending = this.drain(send, connected).finally(() => { this.sending = undefined; });
    return this.sending;
  }

  private async drain(send: (order: Order, url: string) => Promise<Acknowledgement>, connected: () => boolean) {
    let count = 0;
    while (connected()) {
      await this.writes;
      const order = this.state.orders.find(o => o.status === 'pending');
      if (!order) break;
      const ack = await send(structuredClone(order), this.state.apiUrl);
      if (ack.id !== order.id || !ack.receipt || !Number.isFinite(Date.parse(ack.receivedAt)) || ack.total !== order.total)
        throw new Error('El servidor no confirmó correctamente el pedido.');
      await this.commit(draft => {
        const current = draft.orders.find(o => o.id === order.id)!;
        current.status = 'synced';
        current.receipt = ack.receipt;
        current.receivedAt = ack.receivedAt;
      });
      count++;
    }
    return count;
  }
}
