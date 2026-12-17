import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { Motion, type AccelListenerEvent } from '@capacitor/motion';

export interface MuestraMovimiento {
  x: number;
  y: number;
  z: number;
  /** true si el vector incluye la gravedad (lo habitual en Android). */
  conGravedad: boolean;
  magnitud: number;
  intervalo: number;
  timestamp: number;
}

const GRAVEDAD = 9.80665;
/** Umbral para considerar que el teléfono se movió. */
const UMBRAL_MOVIMIENTO = 1.5;
/** Si el sensor no entrega nada en este tiempo, se informa el fallo. */
const ESPERA_SENSOR_MS = 6000;

@Injectable({ providedIn: 'root' })
export class MovimientoService {
  readonly activo = signal(false);
  readonly muestra = signal<MuestraMovimiento | null>(null);
  readonly muestras = signal(0);
  readonly pico = signal(0);
  readonly movimiento = signal(false);
  readonly fallo = signal('');
  readonly mensaje = signal('Sensor detenido. Pulsa «Iniciar sensor» para leer el acelerómetro.');

  private listener: PluginListenerHandle | null = null;
  private vigilante?: ReturnType<typeof setTimeout>;
  private destruido = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destruido = true;
      void this.detener(true);
    });
  }

  async iniciar(): Promise<void> {
    if (this.activo()) return;
    this.fallo.set('');
    this.mensaje.set('Abriendo el acelerómetro…');
    try {
      this.listener = await Motion.addListener('accel', evento => this.procesar(evento));
      if (this.destruido) {
        await this.listener.remove();
        this.listener = null;
        return;
      }
      this.activo.set(true);
      this.mensaje.set('Acelerómetro activo: mueve el teléfono y observa los ejes.');
      clearTimeout(this.vigilante);
      this.vigilante = setTimeout(() => {
        if (this.activo() && this.muestras() === 0) {
          this.fallo.set(
            'Este dispositivo no entregó lecturas del acelerómetro. Puede no tener el sensor o el WebView lo está bloqueando.',
          );
          this.mensaje.set('Sensor sin datos.');
          void this.detener(true);
        }
      }, ESPERA_SENSOR_MS);
    } catch (error) {
      this.fallo.set(
        'No se pudo abrir el acelerómetro: ' +
          (error instanceof Error ? error.message : String(error)) +
          '. Comprueba que el dispositivo tenga el sensor disponible.',
      );
      this.mensaje.set('Sensor no disponible.');
    }
  }

  async detener(silencioso = false): Promise<void> {
    clearTimeout(this.vigilante);
    const listener = this.listener;
    this.listener = null;
    if (listener) {
      try {
        await listener.remove();
      } catch {
        // El WebView pudo destruirse antes de retirar el observador.
      }
    }
    if (this.activo()) {
      this.activo.set(false);
      if (!silencioso) {
        this.mensaje.set('Sensor detenido: el observador del acelerómetro fue retirado.');
      }
    }
  }

  reiniciarPico(): void {
    this.pico.set(0);
  }

  private procesar(evento: AccelListenerEvent): void {
    const conGravedad = this.esVectorValido(evento.accelerationIncludingGravity);
    const vector = conGravedad ? evento.accelerationIncludingGravity : evento.acceleration;
    if (!this.esVectorValido(vector)) return;
    const x = vector.x;
    const y = vector.y;
    const z = vector.z;
    const magnitud = Math.hypot(x, y, z);
    const desvio = conGravedad ? Math.abs(magnitud - GRAVEDAD) : magnitud;
    this.muestra.set({
      x,
      y,
      z,
      conGravedad,
      magnitud,
      intervalo: Number.isFinite(evento.interval) ? evento.interval : 0,
      timestamp: Date.now(),
    });
    this.muestras.update(n => n + 1);
    this.pico.update(p => Math.max(p, magnitud));
    this.movimiento.set(desvio > UMBRAL_MOVIMIENTO);
    if (this.muestras() === 1) {
      this.mensaje.set('Primera lectura recibida del acelerómetro.');
    }
  }

  private esVectorValido(vector: { x: number; y: number; z: number } | null | undefined): boolean {
    return (
      !!vector &&
      Number.isFinite(vector.x) &&
      Number.isFinite(vector.y) &&
      Number.isFinite(vector.z)
    );
  }
}
