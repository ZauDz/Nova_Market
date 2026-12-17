import { Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonApp,
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { NetworkBannerComponent } from '../../detector_red/network-banner.component';
import { OfflineService } from '../../modo_offline/offline.service';
import { CATALOG } from '../../modo_offline/catalog';
import { UbicacionService } from '../../ubicacion/geolocation.service';
import { MovimientoService } from '../../ubicacion/motion.service';
import { MapaComponent } from '../../ubicacion/mapa.component';
import {
  ZONA_TIENDA,
  distanciaMetros,
  distanciaTexto,
  evaluarZona,
  formatearCoordenada,
  type EstadoZona,
  type ZonaRetiro,
} from '../../ubicacion/geo';

const CLAVE_ZONA = 'nova_market_zona_retiro';

function cargarZona(): ZonaRetiro {
  try {
    const guardada = localStorage.getItem(CLAVE_ZONA);
    if (guardada) {
      const zona = JSON.parse(guardada) as Partial<ZonaRetiro>;
      if (
        typeof zona.lat === 'number' &&
        typeof zona.lng === 'number' &&
        typeof zona.radio === 'number' &&
        zona.radio > 0
      ) {
        return {
          nombre: typeof zona.nombre === 'string' ? zona.nombre : 'Mi punto de retiro',
          lat: zona.lat,
          lng: zona.lng,
          radio: zona.radio,
        };
      }
    }
  } catch {
    // Almacenamiento no disponible: se usa la zona de demostración.
  }
  return { ...ZONA_TIENDA };
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonApp,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    NetworkBannerComponent,
    MapaComponent,
  ],
  templateUrl: './app.component.html',
})
export class AppComponent {
  readonly offline = inject(OfflineService);
  readonly ubicacion = inject(UbicacionService);
  readonly movimiento = inject(MovimientoService);
  readonly catalog = CATALOG;

  readonly screen = signal<'catalog' | 'cart' | 'location' | 'motion'>('catalog');
  readonly busy = signal(false);
  readonly zona = signal<ZonaRetiro>(cargarZona());
  readonly centro = signal(0);
  readonly eventos = signal<string[]>([]);

  readonly distancia = computed(() => {
    const fix = this.ubicacion.fix();
    return fix ? distanciaMetros(fix, this.zona()) : null;
  });

  readonly estadoZona = computed<EstadoZona>(() => {
    const fix = this.ubicacion.fix();
    const distancia = this.distancia();
    if (!fix || distancia === null) return 'sin-ubicacion';
    return evaluarZona(distancia, this.zona().radio, fix.accuracy);
  });

  readonly ejes = computed(() => {
    const muestra = this.movimiento.muestra();
    const filas = [
      { clave: 'X', valor: muestra?.x ?? 0 },
      { clave: 'Y', valor: muestra?.y ?? 0 },
      { clave: 'Z', valor: muestra?.z ?? 0 },
    ];
    return filas.map(fila => {
      const limitado = Math.max(-20, Math.min(20, fila.valor));
      const ancho = (Math.abs(limitado) / 20) * 50;
      return { ...fila, izquierda: limitado >= 0 ? 50 : 50 - ancho, ancho };
    });
  });

  private ultimoEstado: EstadoZona = 'sin-ubicacion';
  note = '';
  zonaLat = this.zona().lat;
  zonaLng = this.zona().lng;

  constructor() {
    void this.offline.init();
    effect(() => {
      const estado = this.estadoZona();
      if (estado === this.ultimoEstado) return;
      if (estado !== 'sin-ubicacion' && this.ubicacion.fix()) {
        const hora = new Date().toLocaleTimeString('es-DO', { hour12: false });
        const texto =
          estado === 'dentro'
            ? 'Entrada en la zona de retiro'
            : estado === 'fuera'
              ? 'Salida de la zona de retiro'
              : 'Borde de la zona: la precisión no permite confirmar';
        this.eventos.update(lista => [`${hora} · ${texto}`, ...lista].slice(0, 8));
      }
      this.ultimoEstado = estado;
    });
  }

  quantity(id: string) {
    return this.offline.state().cart.find(p => p.productId === id)?.quantity ?? 0;
  }

  money(amount: number) {
    return 'RD$ ' + amount.toLocaleString('en-US');
  }

  name(id: string) {
    return this.catalog.find(p => p.id === id)?.name ?? id;
  }

  async change(id: string, quantity: number) {
    this.busy.set(true);
    try {
      await this.offline.quantity(id, quantity);
    } finally {
      this.busy.set(false);
    }
  }

  async obtener() {
    await this.ubicacion.obtener();
  }

  async rastrear() {
    await this.ubicacion.iniciarRastreo();
  }

  async detener() {
    await this.ubicacion.detener();
  }

  centrar() {
    this.centro.update(n => n + 1);
  }

  reintentar() {
    void this.ubicacion.obtener();
  }

  cambiarRadio(valor: number | string) {
    const radio = Math.max(20, Math.min(2000, Math.round(Number(valor) || 0)));
    this.guardarZona({ ...this.zona(), radio });
  }

  usarMiUbicacion() {
    const fix = this.ubicacion.fix();
    if (!fix) return;
    this.guardarZona({
      nombre: 'Mi punto de retiro',
      lat: fix.lat,
      lng: fix.lng,
      radio: this.zona().radio,
    });
  }

  restaurarZona() {
    this.guardarZona({ ...ZONA_TIENDA });
  }

  aplicarPunto() {
    const lat = Number(this.zonaLat);
    const lng = Number(this.zonaLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return;
    }
    this.guardarZona({ ...this.zona(), nombre: 'Punto configurado', lat, lng });
  }

  private guardarZona(zona: ZonaRetiro) {
    this.zona.set(zona);
    this.zonaLat = zona.lat;
    this.zonaLng = zona.lng;
    try {
      localStorage.setItem(CLAVE_ZONA, JSON.stringify(zona));
    } catch {
      // Sin almacenamiento la zona vive solo en memoria.
    }
  }

  latTexto() {
    const fix = this.ubicacion.fix();
    return fix ? formatearCoordenada(fix.lat, 'lat') : '—';
  }

  lngTexto() {
    const fix = this.ubicacion.fix();
    return fix ? formatearCoordenada(fix.lng, 'lng') : '—';
  }

  precisionTexto() {
    const fix = this.ubicacion.fix();
    return fix ? `${fix.accuracy.toFixed(0)} m` : '—';
  }

  horaTexto() {
    const fix = this.ubicacion.fix();
    return fix ? new Date(fix.timestamp).toLocaleTimeString('es-DO', { hour12: false }) : '—';
  }

  distanciaActualTexto() {
    const distancia = this.distancia();
    return distancia === null ? '—' : distanciaTexto(distancia);
  }

  permisoTexto() {
    switch (this.ubicacion.permiso()) {
      case 'granted':
        return 'Permiso concedido';
      case 'denied':
        return 'Permiso denegado';
      default:
        return 'Permiso pendiente';
    }
  }

  estadoTexto() {
    switch (this.estadoZona()) {
      case 'dentro':
        return 'Dentro de la zona';
      case 'fuera':
        return 'Fuera de la zona';
      case 'indeterminado':
        return 'Borde sin confirmar';
      default:
        return 'Sin ubicación';
    }
  }

  magnitudTexto() {
    const muestra = this.movimiento.muestra();
    return muestra ? muestra.magnitud.toFixed(2) : '—';
  }
}
