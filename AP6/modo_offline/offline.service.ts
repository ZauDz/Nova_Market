import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Storage, Drivers } from '@ionic/storage';
import { NetworkService } from '../detector_red/network.service';
import { Acknowledgement, LocalState, total } from './catalog';
import { Outbox } from './outbox';

@Injectable({ providedIn: 'root' })
export class OfflineService implements OnDestroy {
  readonly network = inject(NetworkService);
  readonly state = signal<LocalState>({ version: 1, cart: [], orders: [], apiUrl: '' });
  readonly ready = signal(false);
  readonly error = signal('');
  readonly syncing = signal(false);
  readonly server = signal<'unknown' | 'reachable' | 'unreachable'>('unknown');
  readonly message = signal('Inicializando almacenamiento local…');
  readonly driver = signal('');
  readonly pending = computed(() => this.state().orders.filter(o => o.status === 'pending').length);
  readonly synced = computed(() => this.state().orders.filter(o => o.status === 'synced').length);
  readonly cartTotal = computed(() => total(this.state().cart));
  private box!: Outbox;
  private storage = new Storage({ name: 'nova_market_ap4', driverOrder: [Drivers.IndexedDB] });
  private unsubscribe?: () => void;
  private timer?: ReturnType<typeof setTimeout>;
  private backoff = 2000;
  private initialization?: Promise<void>;

  init() { return this.initialization ??= this.initialize(); }

  private async initialize() {
    try {
      await this.storage.create();
      this.driver.set(this.storage.driver ?? 'IndexedDB');
      const defaultUrl = Capacitor.isNativePlatform() ? 'http://10.0.2.2:8304' :
        `http://${location.hostname || 'localhost'}:8304`;
      this.box = new Outbox(this.storage, defaultUrl, state => this.state.set(state));
      await this.box.init();
      this.ready.set(true);
      this.message.set('Carrito y pedidos disponibles en este dispositivo.');
      this.unsubscribe = this.network.subscribe(status => {
        clearTimeout(this.timer);
        if (status.connected) {
          this.backoff = 2000;
          void this.synchronize();
        } else {
          this.server.set('unknown');
          this.message.set('Estas sin conexion, tus datos se guardaran localmente.');
        }
      });
      await this.network.init();
    } catch (error) {
      this.error.set('No se pudo abrir el almacenamiento: ' + this.describe(error));
    }
  }

  async quantity(id: string, quantity: number) {
    try { await this.box.setQuantity(id, quantity); this.error.set(''); }
    catch (error) { this.error.set('No se guardó el cambio: ' + this.describe(error)); }
  }

  async saveOrder(note: string): Promise<boolean> {
    try {
      await this.box.enqueue(note);
      this.error.set('');
      this.message.set('Pedido guardado localmente. Pendiente de confirmación del servidor.');
      void this.synchronize();
      return true;
    } catch (error) {
      this.error.set('No se guardó el pedido: ' + this.describe(error));
      return false;
    }
  }

  async configure(url: string) {
    try {
      await this.box.setApiUrl(url);
      this.error.set('');
      this.server.set('unknown');
      this.backoff = 2000;
      await this.synchronize();
    } catch (error) { this.error.set(this.describe(error)); }
  }

  async synchronize() {
    if (!this.ready() || !this.network.status()?.connected || this.syncing()) return;
    clearTimeout(this.timer);
    this.syncing.set(true);
    this.message.set('Comprobando servidor y sincronizando pendientes…');
    try {
      await this.request(this.state().apiUrl + '/api/health');
      this.server.set('reachable');
      const count = await this.box.sync((order, url) =>
        this.request(url + '/api/orders', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': order.id },
          body: JSON.stringify({ id: order.id, createdAt: order.createdAt, items: order.items, note: order.note }),
        }) as Promise<Acknowledgement>, () => !!this.network.status()?.connected);
      this.backoff = 2000;
      this.message.set(count ? `Sincronización completada: ${count} pedido(s) confirmado(s) por el servidor.` :
        this.pending() ? 'Pendientes guardados. Se enviarán al recuperar la conexión.' : 'Todo al día. No hay pedidos pendientes.');
    } catch (error) {
      this.server.set('unreachable');
      this.message.set('Servidor no disponible. Los datos siguen guardados; reintentaremos automáticamente. ' + this.describe(error));
    } finally {
      this.syncing.set(false);
      // También reintenta cuando hay WiFi sin acceso al servidor; no depende de otro cambio de red.
      if (this.network.status()?.connected && (this.pending() || this.server() === 'unreachable')) {
        this.timer = setTimeout(() => void this.synchronize(), this.backoff);
        this.backoff = Math.min(this.backoff * 2, 30000);
      }
    }
  }

  private async request(url: string, init: RequestInit = {}) {
    if (Capacitor.isNativePlatform()) {
      // Transporte nativo: evita mezclar el origen HTTPS local del WebView
      // con la API HTTP de laboratorio. Release usará una URL HTTPS.
      const response = await CapacitorHttp.request({
        url, method: init.method ?? 'GET',
        headers: (init.headers as Record<string, string>) ?? {},
        data: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
        connectTimeout: 7000, readTimeout: 7000,
      });
      if (response.status < 200 || response.status >= 300) throw new Error('HTTP ' + response.status);
      return typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    }
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(7000), cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }
  private describe(error: unknown) { return error instanceof Error ? error.message : String(error); }
  ngOnDestroy() { this.unsubscribe?.(); clearTimeout(this.timer); }
}
