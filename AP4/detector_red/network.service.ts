import { Injectable, OnDestroy, signal } from '@angular/core';
import { Network, ConnectionStatus } from '@capacitor/network';
import { App } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';

@Injectable({ providedIn: 'root' })
export class NetworkService implements OnDestroy {
  readonly status = signal<ConnectionStatus | null>(null);
  readonly error = signal('');
  private handles: PluginListenerHandle[] = [];
  private initialization?: Promise<void>;
  private observers = new Set<(status: ConnectionStatus) => void>();
  private revision = 0;

  init(): Promise<void> {
    return this.initialization ??= this.initialize();
  }

  private async initialize() {
    try {
      // Registrar primero evita perder una reconexión mientras getStatus resuelve.
      this.handles.push(await Network.addListener('networkStatusChange', status => {
        this.revision++;
        this.publish(status);
      }));
      await this.refresh();
      this.handles.push(await App.addListener('appStateChange', state => {
        if (state.isActive) void this.refresh().catch(() => {
          this.error.set('No se pudo consultar la red. Tus pedidos siguen guardados.');
        });
      }));
    } catch {
      this.error.set('No se pudo iniciar el detector. Cierra y vuelve a abrir la app.');
    }
  }

  async refresh() {
    const revision = this.revision;
    const status = await Network.getStatus(); // Una fotografía del estado actual.
    if (revision === this.revision) this.publish(status);
  }

  subscribe(callback: (status: ConnectionStatus) => void) {
    this.observers.add(callback);
    return () => this.observers.delete(callback);
  }

  private publish(status: ConnectionStatus) {
    this.status.set(status);
    this.error.set('');
    for (const callback of this.observers) callback(status);
  }

  ngOnDestroy() {
    // Solo quitamos nuestros listeners, no los de otros módulos.
    for (const handle of this.handles) void handle.remove();
    this.observers.clear();
  }
}
