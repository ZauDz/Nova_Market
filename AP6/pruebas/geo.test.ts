import { describe, expect, it } from 'vitest';
import {
  ZONA_TIENDA,
  describirFallo,
  distanciaMetros,
  distanciaTexto,
  evaluarZona,
  formatearCoordenada,
} from '../ubicacion/geo';

describe('Haversine', () => {
  it('devuelve 0 entre el mismo punto', () => {
    expect(distanciaMetros(ZONA_TIENDA, ZONA_TIENDA)).toBe(0);
  });

  it('calcula una distancia conocida (Mao → Santiago, ~70 km)', () => {
    const santiago = { lat: 19.4517, lng: -70.697 };
    const distancia = distanciaMetros(ZONA_TIENDA, santiago);
    expect(distancia).toBeGreaterThan(30000);
    expect(distancia).toBeLessThan(90000);
  });

  it('es simétrica', () => {
    const a = { lat: 19.55, lng: -71.08 };
    const b = { lat: 19.56, lng: -71.07 };
    expect(distanciaMetros(a, b)).toBeCloseTo(distanciaMetros(b, a), 6);
  });

  it('aproxima 111.2 km por grado de latitud', () => {
    const distancia = distanciaMetros({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    expect(distancia).toBeGreaterThan(111000);
    expect(distancia).toBeLessThan(111500);
  });
});

describe('Geofencing con margen de precisión', () => {
  it('está dentro cuando la distancia más la precisión no supera el radio', () => {
    expect(evaluarZona(20, 100, 5)).toBe('dentro');
  });

  it('está fuera cuando la distancia menos la precisión supera el radio', () => {
    expect(evaluarZona(150, 100, 5)).toBe('fuera');
  });

  it('queda indeterminado cuando el error cruza el borde', () => {
    expect(evaluarZona(102, 100, 10)).toBe('indeterminado');
  });

  it('sin radio válido no hay clasificación', () => {
    expect(evaluarZona(10, 0, 5)).toBe('sin-ubicacion');
    expect(evaluarZona(Number.NaN, 100, 5)).toBe('sin-ubicacion');
  });

  it('una precisión enorme impide confirmar el estado', () => {
    expect(evaluarZona(30, 100, 200)).toBe('indeterminado');
  });
});

describe('Mensajes de error del plugin', () => {
  it('explica el permiso denegado', () => {
    const fallo = describirFallo(1);
    expect(fallo.titulo).toContain('Permiso');
    expect(fallo.accion).toContain('Ajustes');
  });

  it('explica la ubicación desactivada', () => {
    expect(describirFallo(2).titulo).toContain('desactivada');
  });

  it('explica el tiempo de espera agotado', () => {
    expect(describirFallo(3).titulo).toContain('tardó');
  });

  it('conserva el mensaje del sistema cuando existe', () => {
    expect(describirFallo(2, 'GPS apagado por el usuario').detalle).toContain('GPS apagado');
  });

  it('cubre códigos desconocidos', () => {
    expect(describirFallo(99).titulo).toContain('No se pudo');
  });
});

describe('Formato de coordenadas y distancias', () => {
  it('usa hemisferios correctos', () => {
    expect(formatearCoordenada(19.55156, 'lat')).toBe('19.551560° N');
    expect(formatearCoordenada(-71.07769, 'lng')).toBe('71.077690° O');
    expect(formatearCoordenada(-33.4, 'lat')).toBe('33.400000° S');
    expect(formatearCoordenada(2.17, 'lng')).toBe('2.170000° E');
  });

  it('cambia a kilómetros cuando corresponde', () => {
    expect(distanciaTexto(8.44)).toBe('8.4 m');
    expect(distanciaTexto(143.2)).toBe('143 m');
    expect(distanciaTexto(1240)).toBe('1.24 km');
  });
});
