/**
 * Lógica pura de la Unidad VI: coordenadas, distancia Haversine y
 * clasificación del geofencing. Se mantiene separada de Angular y de
 * Capacitor para poder probarla sin dispositivo.
 */

export interface Coordenada {
  lat: number;
  lng: number;
}

export interface ZonaRetiro extends Coordenada {
  nombre: string;
  /** Radio en metros. */
  radio: number;
}

export type EstadoZona = 'dentro' | 'fuera' | 'indeterminado' | 'sin-ubicacion';

export interface GeoFix extends Coordenada {
  /** Precisión horizontal informada por el dispositivo, en metros. */
  accuracy: number;
  altitude: number | null;
  heading: number | null;
  speed: number | null;
  /** Momento de la lectura, en milisegundos. */
  timestamp: number;
}

export interface GeoFallo {
  codigo: number;
  titulo: string;
  detalle: string;
  accion: string;
}

const RADIO_TIERRA_M = 6371008.8;

/** Punto de retiro de demostración: Mao, Valverde, República Dominicana. */
export const ZONA_TIENDA: ZonaRetiro = {
  nombre: 'Tienda Nova Market · Mao',
  lat: 19.55156,
  lng: -71.07769,
  radio: 150,
};

/** Distancia ortodrómica entre dos coordenadas, en metros (fórmula de Haversine). */
export function distanciaMetros(a: Coordenada, b: Coordenada): number {
  const rad = (grados: number) => (grados * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Clasifica la posición respecto al perímetro teniendo en cuenta la
 * precisión del GPS. Si el margen de error cruza el borde no se afirma
 * «dentro» ni «fuera»: se informa «indeterminado».
 */
export function evaluarZona(distancia: number, radio: number, precision: number): EstadoZona {
  if (!Number.isFinite(distancia) || !Number.isFinite(radio) || radio <= 0) return 'sin-ubicacion';
  const margen = Number.isFinite(precision) && precision > 0 ? precision : 0;
  if (distancia + margen <= radio) return 'dentro';
  if (distancia - margen > radio) return 'fuera';
  return 'indeterminado';
}

/** Traduce los códigos del plugin Geolocation a mensajes accionables. */
export function describirFallo(codigo: number, mensaje?: string): GeoFallo {
  const detalle = mensaje?.trim();
  switch (codigo) {
    case 1:
      return {
        codigo,
        titulo: 'Permiso de ubicación denegado',
        detalle: detalle || 'El sistema no autorizó el acceso a la ubicación de este dispositivo.',
        accion:
          'Abre Ajustes → Aplicaciones → Nova Market VI → Permisos → Ubicación y elige «Permitir». Luego pulsa Reintentar.',
      };
    case 2:
      return {
        codigo,
        titulo: 'Ubicación desactivada o sin señal',
        detalle: detalle || 'El GPS no entregó una posición: la ubicación del teléfono está apagada o no hay señal.',
        accion:
          'Activa la ubicación en el panel rápido de Android. Si ya está activa, sal a un espacio abierto y vuelve a intentar.',
      };
    case 3:
      return {
        codigo,
        titulo: 'La lectura tardó demasiado',
        detalle: detalle || 'El dispositivo no respondió dentro del tiempo de espera configurado.',
        accion:
          'Comprueba que la ubicación esté activa, espera unos segundos y pulsa Reintentar. En interiores la primera lectura puede tardar más.',
      };
    default:
      return {
        codigo,
        titulo: 'No se pudo obtener la ubicación',
        detalle: detalle || 'Ocurrió un error inesperado al consultar el GPS.',
        accion: 'Verifica los permisos y la ubicación del sistema, y vuelve a intentar.',
      };
  }
}

/** 19.551560 → «19.551560° N». */
export function formatearCoordenada(valor: number, eje: 'lat' | 'lng'): string {
  if (!Number.isFinite(valor)) return '—';
  const hemisferio = eje === 'lat' ? (valor >= 0 ? 'N' : 'S') : valor >= 0 ? 'E' : 'O';
  return `${Math.abs(valor).toFixed(6)}° ${hemisferio}`;
}

/** Distancia legible: 8.4 m · 143 m · 1.24 km. */
export function distanciaTexto(metros: number): string {
  if (!Number.isFinite(metros)) return '—';
  if (metros < 1000) return `${metros < 100 ? metros.toFixed(1) : metros.toFixed(0)} m`;
  return `${(metros / 1000).toFixed(2)} km`;
}
