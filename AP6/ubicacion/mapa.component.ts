import {
  Component,
  ElementRef,
  afterNextRender,
  effect,
  input,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import type { EstadoZona, GeoFix, ZonaRetiro } from './geo';

const COLOR_ZONA: Record<EstadoZona, string> = {
  dentro: '#1f7a4d',
  fuera: '#ad440c',
  indeterminado: '#b8860b',
  'sin-ubicacion': '#6b7c72',
};

function iconoUsuario(): L.DivIcon {
  return L.divIcon({
    className: 'marcador-usuario',
    html: '<span></span>',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

function iconoZona(): L.DivIcon {
  return L.divIcon({
    className: 'marcador-zona',
    html: '<span>★</span>',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

@Component({
  selector: 'app-mapa',
  standalone: true,
  template: `<div #host class="mapa" role="application" aria-label="Mapa de tu ubicación y de la zona de retiro"></div>`,
  styles: `
    .mapa {
      height: 330px;
      width: 100%;
      border: 1px solid #dce4dd;
      border-radius: 14px;
      background: #e9eee7;
      z-index: 0;
    }
  `,
})
export class MapaComponent {
  readonly fix = input<GeoFix | null>(null);
  readonly zona = input<ZonaRetiro | null>(null);
  readonly estado = input<EstadoZona>('sin-ubicacion');
  /** Contador: cada incremento recentra el mapa en la última lectura. */
  readonly centrar = input(0);

  private host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  private mapa?: L.Map;
  private marcadorUsuario?: L.Marker;
  private circuloPrecision?: L.Circle;
  private marcadorZona?: L.Marker;
  private circuloZona?: L.Circle;
  private encuadreInicial = false;
  private ultimoCentrado = 0;

  constructor() {
    afterNextRender(() => this.crear());
    effect(() => {
      const fix = this.fix();
      const zona = this.zona();
      const estado = this.estado();
      const centrar = this.centrar();
      this.pintar(fix, zona, estado, centrar);
    });
  }

  private crear(): void {
    const mapa = L.map(this.host().nativeElement, {
      zoomControl: true,
      attributionControl: true,
      zoomSnap: 0.5,
      // La rueda no secuestra el desplazamiento de la página; en el teléfono
      // se usa pellizco o los botones de zoom.
      scrollWheelZoom: false,
    }).setView([19.55156, -71.07769], 15);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(mapa);

    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(mapa);
    this.mapa = mapa;
    this.pintar(this.fix(), this.zona(), this.estado(), 0);
    requestAnimationFrame(() => mapa.invalidateSize());
  }

  private pintar(
    fix: GeoFix | null,
    zona: ZonaRetiro | null,
    estado: EstadoZona,
    centrar: number,
  ): void {
    const mapa = this.mapa;
    if (!mapa) return;

    if (zona) {
      if (!this.circuloZona) {
        this.circuloZona = L.circle([zona.lat, zona.lng], {
          radius: zona.radio,
          color: COLOR_ZONA[estado],
          weight: 2,
          fillColor: COLOR_ZONA[estado],
          fillOpacity: 0.12,
        }).addTo(mapa);
      } else {
        this.circuloZona.setLatLng([zona.lat, zona.lng]).setRadius(zona.radio);
        this.circuloZona.setStyle({ color: COLOR_ZONA[estado], fillColor: COLOR_ZONA[estado] });
      }
      if (!this.marcadorZona) {
        this.marcadorZona = L.marker([zona.lat, zona.lng], {
          icon: iconoZona(),
          title: zona.nombre,
        }).addTo(mapa);
      } else {
        this.marcadorZona.setLatLng([zona.lat, zona.lng]);
      }
    }

    if (fix) {
      if (!this.marcadorUsuario) {
        this.marcadorUsuario = L.marker([fix.lat, fix.lng], {
          icon: iconoUsuario(),
          title: 'Tu ubicación',
          zIndexOffset: 500,
        }).addTo(mapa);
      } else {
        this.marcadorUsuario.setLatLng([fix.lat, fix.lng]);
      }

      const radioPrecision = Math.max(fix.accuracy, 1);
      if (!this.circuloPrecision) {
        this.circuloPrecision = L.circle([fix.lat, fix.lng], {
          radius: radioPrecision,
          color: '#2f6f8f',
          weight: 1,
          fillColor: '#2f6f8f',
          fillOpacity: 0.15,
        }).addTo(mapa);
      } else {
        this.circuloPrecision.setLatLng([fix.lat, fix.lng]).setRadius(radioPrecision);
      }

      if (!this.encuadreInicial) {
        if (zona) {
          mapa.fitBounds(
            L.latLngBounds([
              [fix.lat, fix.lng],
              [zona.lat, zona.lng],
            ]),
            { padding: [45, 45], maxZoom: 17 },
          );
        } else {
          mapa.setView([fix.lat, fix.lng], 17);
        }
        this.encuadreInicial = true;
      } else if (centrar > this.ultimoCentrado) {
        mapa.setView([fix.lat, fix.lng], 18);
      }
    }

    if (centrar > this.ultimoCentrado) this.ultimoCentrado = centrar;
  }
}
