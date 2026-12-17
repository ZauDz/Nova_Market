import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Capacitor, type PermissionState } from '@capacitor/core';
import { Geolocation, type Position, type PositionOptions } from '@capacitor/geolocation';
import { describirFallo, type GeoFallo, type GeoFix } from './geo';

const OPCIONES: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 0,
};

/** Límite propio: el plugin no siempre rechaza si el GPS queda mudo. */
const LIMITE_LECTURA_MS = 20000;

@Injectable({ providedIn: 'root' })
export class UbicacionService {
  readonly nativo = Capacitor.isNativePlatform();
  readonly permiso = signal<PermissionState>('prompt');
  readonly fix = signal<GeoFix | null>(null);
  readonly rastreando = signal(false);
  readonly cargando = signal(false);
  readonly fallo = signal<GeoFallo | null>(null);
  readonly lecturas = signal(0);
  readonly mensaje = signal('Pulsa «Obtener mi ubicación» para leer el GPS del dispositivo.');

  private watchId: string | null = null;
  private destruido = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destruido = true;
      void this.detener(true);
    });
    void this.revisarPermiso();
  }

  /** Consulta el permiso sin abrir diálogos. */
  async revisarPermiso(): Promise<void> {
    try {
      const estado = await Geolocation.checkPermissions();
      this.permiso.set(estado.location);
      if (estado.location === 'granted') {
        this.mensaje.set('Permiso concedido. Listo para leer la ubicación real.');
      } else if (estado.location === 'denied') {
        this.mensaje.set('El permiso de ubicación está denegado en el sistema.');
      }
    } catch {
      // checkPermissions lanza si la ubicación del sistema está apagada.
      this.permiso.set('prompt');
    }
  }

  /** Una lectura puntual de alta precisión. */
  async obtener(): Promise<boolean> {
    if (this.cargando()) return false;
    this.cargando.set(true);
    this.fallo.set(null);
    try {
      if (!(await this.asegurarPermiso())) return false;
      this.mensaje.set('Solicitando una lectura GPS de alta precisión…');
      const posicion = await this.conLimite(Geolocation.getCurrentPosition(OPCIONES));
      this.aplicar(posicion);
      this.mensaje.set('Ubicación real recibida del dispositivo.');
      return true;
    } catch (error) {
      this.registrarFallo(error);
      return false;
    } finally {
      this.cargando.set(false);
    }
  }

  /** Rastreo continuo con watchPosition(); cada lectura actualiza el mapa. */
  async iniciarRastreo(): Promise<void> {
    if (this.rastreando() || this.cargando()) return;
    this.cargando.set(true);
    this.fallo.set(null);
    try {
      if (!(await this.asegurarPermiso())) return;
      this.watchId = await Geolocation.watchPosition(
        { ...OPCIONES, timeout: 20000, maximumAge: 1000 },
        (posicion, error) => {
          if (this.destruido) return;
          if (error) {
            this.registrarFallo(error);
            if ((error as { code?: number }).code === 1) void this.detener();
            return;
          }
          if (posicion) {
            this.aplicar(posicion);
            this.mensaje.set('Rastreo activo: el mapa se mueve con cada lectura GPS.');
          }
        },
      );
      this.rastreando.set(true);
      this.mensaje.set('Rastreo iniciado con watchPosition(). Mantén la app abierta.');
    } catch (error) {
      this.registrarFallo(error);
    } finally {
      this.cargando.set(false);
    }
  }

  /** Libera el observador con clearWatch() para no consumir batería. */
  async detener(silencioso = false): Promise<void> {
    const id = this.watchId;
    this.watchId = null;
    if (id) {
      try {
        await Geolocation.clearWatch({ id });
      } catch {
        // Si el WebView se destruyó, el observador ya no existe.
      }
    }
    if (this.rastreando()) {
      this.rastreando.set(false);
      if (!silencioso) this.mensaje.set('Rastreo detenido y observador liberado con clearWatch().');
    }
  }

  private async asegurarPermiso(): Promise<boolean> {
    try {
      let estado = await Geolocation.checkPermissions();
      if (estado.location !== 'granted') {
        this.mensaje.set('Android solicitará permiso de ubicación…');
        estado = await Geolocation.requestPermissions({ permissions: ['location'] });
      }
      this.permiso.set(estado.location);
      if (estado.location === 'denied') {
        this.fallo.set(
          describirFallo(1, 'El sistema denegó el acceso a la ubicación de este dispositivo.'),
        );
        this.mensaje.set('Sin permiso de ubicación no es posible leer el GPS.');
        return false;
      }
      if (estado.location !== 'granted') {
        this.fallo.set(
          describirFallo(1, 'El permiso quedó pendiente: no se autorizó la ubicación.'),
        );
        return false;
      }
      return true;
    } catch (error) {
      // checkPermissions/requestPermissions lanzan si la ubicación está apagada.
      this.registrarFallo(error);
      return false;
    }
  }

  private conLimite<T>(promesa: Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const temporizador = setTimeout(() => reject({ code: 3 }), LIMITE_LECTURA_MS);
      promesa.then(
        valor => {
          clearTimeout(temporizador);
          resolve(valor);
        },
        error => {
          clearTimeout(temporizador);
          reject(error);
        },
      );
    });
  }

  private aplicar(posicion: Position): void {
    const c = posicion.coords;
    const numero = (valor: number | null | undefined) =>
      typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
    this.fix.set({
      lat: c.latitude,
      lng: c.longitude,
      accuracy: numero(c.accuracy) ?? 0,
      altitude: numero(c.altitude),
      heading: numero(c.heading),
      speed: numero(c.speed),
      timestamp: posicion.timestamp || Date.now(),
    });
    this.lecturas.update(n => n + 1);
    this.fallo.set(null);
  }

  private registrarFallo(error: unknown): void {
    const codigo =
      typeof error === 'object' && error !== null && 'code' in error
        ? Number((error as { code?: unknown }).code)
        : 0;
    const mensaje =
      error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message?: unknown }).message ?? '')
          : '';
    // Algunos equipos informan «location services are not enabled» sin código
    // numérico; se traduce igualmente al caso de ubicación desactivada.
    const codigoFinal =
      (!Number.isFinite(codigo) || codigo === 0) &&
      /location services|not enabled|disabled|apagad|desactivad/i.test(mensaje)
        ? 2
        : codigo;
    this.fallo.set(describirFallo(Number.isFinite(codigoFinal) ? codigoFinal : 0, mensaje));
    this.mensaje.set('No se pudo obtener la ubicación.');
  }
}
