import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, AlignmentType, ImageRun, Footer, PageNumber, BorderStyle, ExternalHyperlink,
  TableOfContents, VerticalAlign,
} from 'docx';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.resolve(root, '../Entrega_Semana6');
const capturas = path.join(root, 'documentacion/capturas');
const AZUL = '156082', VERDE = '213932', NARANJA = 'AD440C', GRIS = '5F6B64';

/* ------------------------------------------------------------------ */
/* Utilidades de formato                                               */
/* ------------------------------------------------------------------ */

const p = (text, options = {}) => new Paragraph({
  alignment: AlignmentType.JUSTIFIED,
  spacing: { after: 130, line: 360 },
  children: [new TextRun({ text, font: 'Arial', size: 24, ...options })],
});

const lead = (text) => new Paragraph({
  alignment: AlignmentType.JUSTIFIED,
  spacing: { after: 160, line: 360 },
  children: [new TextRun({ text, font: 'Arial', size: 24 })],
});

const bullet = (text, level = 0) => new Paragraph({
  bullet: { level },
  alignment: AlignmentType.JUSTIFIED,
  spacing: { after: 90, line: 360 },
  children: [new TextRun({ text, font: 'Arial', size: 24 })],
});

const h1 = (text, pageBreak = false) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  pageBreakBefore: pageBreak,
  spacing: { before: 260, after: 180, line: 360 },
  children: [new TextRun({ text, font: 'Arial', size: 28, bold: true, color: '000000' })],
});

const h2 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 220, after: 100, line: 360 },
  children: [new TextRun({ text, font: 'Arial', size: 24, bold: true, color: '000000' })],
});

const caption = (text) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: 40, after: 220, line: 300 },
  children: [new TextRun({ text, font: 'Arial', size: 20, italics: true, color: GRIS })],
});

const espacio = (n = 1) => Array.from({ length: n }, () => new Paragraph({ children: [], spacing: { after: 0 } }));

const coverLine = (text, bold = false) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: 220, after: 150, line: 360 },
  children: [new TextRun({ text, font: 'Arial', size: 40, bold, color: '000000' })],
});

const footer = new Footer({
  children: [new Paragraph({
    alignment: AlignmentType.RIGHT,
    children: [new TextRun({
      children: ['Nova Market · Unidad VI     |     ', PageNumber.CURRENT],
      font: 'Arial', size: 18, color: GRIS,
    })],
  })],
});

function table(headers, rows, widths, fontSize = 19) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: widths,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'C9D3CC' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'C9D3CC' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'C9D3CC' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'C9D3CC' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'C9D3CC' },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'C9D3CC' },
    },
    rows: [headers, ...rows].map((row, index) => new TableRow({
      tableHeader: index === 0,
      cantSplit: true,
      children: row.map((text, column) => new TableCell({
        width: { size: widths[column], type: WidthType.DXA },
        shading: { fill: index === 0 ? VERDE : index % 2 ? 'F5F7F2' : 'FFFFFF' },
        margins: { top: 90, bottom: 90, left: 120, right: 120 },
        verticalAlign: VerticalAlign.CENTER,
        children: [new Paragraph({
          alignment: index === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { after: 20, line: 260 },
          children: [new TextRun({
            text, font: 'Arial', size: fontSize,
            bold: index === 0 || column === 0,
            color: index === 0 ? 'FFFFFF' : VERDE,
          })],
        })],
      })),
    })),
  });
}

async function captura(nombre, pie) {
  const archivo = path.join(capturas, nombre);
  try {
    const data = await readFile(archivo);
    return [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 40 },
        children: [new ImageRun({
          type: 'png',
          data,
          transformation: { width: 300, height: 667 },
          altText: { title: pie, description: pie, name: nombre },
        })],
      }),
      caption(pie),
    ];
  } catch {
    return [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 160, after: 100 },
        children: [new TextRun({
          text: `[Captura pendiente: ${nombre}]`, font: 'Arial', size: 20, italics: true, color: '999999',
        })],
      }),
      caption(pie),
    ];
  }
}

const link = (text, url) => new ExternalHyperlink({
  link: url,
  children: [new TextRun({ text, font: 'Arial', size: 22, color: '0563C1', underline: {} })],
});

const referencia = (texto, url) => new Paragraph({
  alignment: AlignmentType.LEFT,
  spacing: { after: 90, line: 300 },
  indent: { left: 560, hanging: 560 },
  children: [
    new TextRun({ text: texto + ' ', font: 'Arial', size: 22 }),
    link(url, url),
  ],
});

/* ------------------------------------------------------------------ */
/* Portada                                                             */
/* ------------------------------------------------------------------ */

const portada = [
  ...espacio(3),
  coverLine('UNIVERSIDAD ABIERTA PARA ADULTOS', true),
  ...espacio(2),
  coverLine('Participante', true),
  coverLine('Zaury Jose Diaz Hiraldo'),
  coverLine('Matrícula', true),
  coverLine('100083984'),
  coverLine('Facilitador', true),
  coverLine('Joan Manuel Gregorio Pérez'),
  coverLine('Tema', true),
  coverLine('Servicios de Localización y Sensores'),
  coverLine('Asignatura', true),
  coverLine('ISW-307 · Programación de Dispositivos Móviles'),
  coverLine('Fecha', true),
  coverLine('16/12/2026'),
];

/* ------------------------------------------------------------------ */
/* Índice                                                              */
/* ------------------------------------------------------------------ */

const indice = [
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 240, line: 360 },
    children: [new TextRun({ text: 'ÍNDICE', font: 'Arial', size: 28, bold: true })],
  }),
  new TableOfContents('Índice', { hyperlink: true, headingStyleRange: '1-2' }),
];

/* ------------------------------------------------------------------ */
/* Cuerpo                                                              */
/* ------------------------------------------------------------------ */

const cuerpo = [];

cuerpo.push(
  h1('1. Introducción y objetivo', true),
  p('Nova Market es un prototipo de tienda de barrio desarrollado en las unidades anteriores. Ya cuenta con catálogo, carrito persistente, funcionamiento sin internet y un módulo de intercambio de pedidos por Bluetooth. La Unidad VI incorpora servicios de localización y sensores: la aplicación lee el GPS real del teléfono, dibuja la posición en un mapa, calcula si el usuario está dentro de la zona de retiro y muestra la aceleración del dispositivo en los tres ejes.'),
  p('El objetivo general es integrar esos servicios en una función útil del negocio y no en una demostración aislada. En Nova Market, la ubicación sirve para comprobar que el cliente está cerca del punto de retiro antes de confirmar el pedido. El acelerómetro permite observar si el teléfono se movió, un dato que puede relacionarse con el traslado del pedido o con la manipulación del equipo durante la entrega.'),
  lead('Objetivos específicos:'),
  bullet('Leer latitud, longitud, precisión, altitud, rumbo y velocidad mediante el plugin oficial de Geolocalización de Capacitor.'),
  bullet('Representar la posición del usuario, el círculo de precisión y el perímetro de retiro con Leaflet y OpenStreetMap.'),
  bullet('Mantener un rastreo continuo con watchPosition() y liberar el observador con clearWatch() al detenerlo o cerrar la app.'),
  bullet('Implementar un geofencing por radio con la fórmula de Haversine y un margen basado en la precisión del GPS.'),
  bullet('Leer el acelerómetro con @capacitor/motion, calcular la magnitud y detectar movimiento.'),
  bullet('Manejar permisos denegados, ubicación desactivada, falta de señal y tiempo de espera agotado con mensajes claros.'),
  p('La ubicación que se muestra siempre proviene del dispositivo. La única simulación admitida es la del perímetro virtual: el punto de retiro y su radio son configurables, mientras que la posición del usuario es una lectura real. El rastreo funciona con la aplicación en primer plano; no se declara funcionamiento en segundo plano porque exigiría un servicio en primer plano y permisos adicionales que esta entrega no implementa.'),
);

cuerpo.push(
  h1('2. Fundamentos de localización y sensores'),
  h2('2.1 De la posición del sistema a la aplicación'),
  p('Android obtiene la ubicación de varias fuentes: el receptor GNSS (GPS, GLONASS, Galileo, BeiDou), la red móvil y Wi-Fi, y sensores inerciales que ayudan a estimar el desplazamiento. El sistema combina esas fuentes según la precisión solicitada y el consumo de energía. Una lectura no es un punto exacto: incluye una latitud, una longitud y un radio de precisión en metros.'),
  p('Capacitor expone una API común para Android, iOS y web. En Android, el plugin de Geolocalización solicita permisos en tiempo de ejecución, consulta la posición con getCurrentPosition(), observa los cambios con watchPosition() y libera el observador con clearWatch(). Las opciones enableHighAccuracy, timeout y maximumAge controlan la calidad y la antigüedad aceptable de la lectura.'),
  p('Los permisos de ubicación se solicitan en tiempo de ejecución desde Android 6.0 (API 23). La guía de la asignatura los sitúa en Android 10; la precisión es importante: Android 10 incorporó el permiso de ubicación en segundo plano y Android 12 añadió la elección entre ubicación aproximada y precisa. En este proyecto se solicitan ACCESS_COARSE_LOCATION y ACCESS_FINE_LOCATION, y el plugin pide el permiso al usuario la primera vez que se usa la función.'),
  h2('2.2 Precisión, tiempo de espera y calidad de la lectura'),
  p('El valor accuracy representa un radio de confianza: cuanto menor es, más fiable es la posición. Una precisión de 5 m indica que la posición real está probablemente dentro de un círculo de 5 m; una de 60 m deja un margen enorme. En interiores, entre edificios altos o con el GPS recién activado, la primera lectura puede tardar y llegar con poca calidad.'),
  p('Solicitar alta precisión no garantiza que el sistema use únicamente el GPS. Android puede combinar Wi-Fi, red móvil y sensores, y el resultado depende del hardware y del entorno. Por eso la aplicación muestra la precisión y no la oculta, y el geofencing la usa como margen de incertidumbre.'),
  p('También se configuró un tiempo de espera. El plugin recibe timeout: 15000 y la aplicación añade un límite propio de 20 segundos con Promise.race. Si el GPS queda mudo, la interfaz no se queda cargando indefinidamente: informa el problema y permite reintentar.'),
  h2('2.3 Mapas web dentro de una aplicación híbrida'),
  p('Leaflet es una biblioteca JavaScript de mapas interactivos, ligera y de código abierto. OpenStreetMap proporciona los mosaicos y los datos geográficos. La combinación no requiere clave de API y permite dibujar marcadores, círculos y polígonos sobre un mapa base. El contenedor debe tener una altura definida; de lo contrario, Leaflet no puede calcular su tamaño.'),
  p('Los mosaicos se descargan por HTTPS desde los servidores de OpenStreetMap, por lo que el mapa necesita internet. La lectura del GPS, el cálculo de distancia y el estado del geofencing siguen funcionando sin conexión. La atribución a OpenStreetMap es obligatoria y se muestra en la esquina del mapa.'),
  h2('2.4 Geofencing y fórmula de Haversine'),
  p('El geofencing consiste en definir un área virtual y detectar cuándo un dispositivo entra o sale de ella. Android ofrece una API de geofencing basada en Google Play Services, pero está orientada a notificaciones en segundo plano y depende de servicios propietarios. Para esta entrega se implementó el cálculo en la aplicación con la fórmula de Haversine, que permite explicar y probar cada paso.'),
  p('La fórmula calcula la distancia ortodrómica entre dos puntos sobre una esfera a partir de sus latitudes y longitudes. Con radios pequeños, el error respecto a un modelo elipsoidal es despreciable para la decisión de entrada y salida. La aplicación compara la distancia con el radio y, además, suma y resta la precisión del GPS: si el margen cruza el borde, el estado es «borde sin confirmar» en lugar de afirmar «dentro» o «fuera».'),
  h2('2.5 Acelerómetro y giroscopio'),
  p('El acelerómetro mide la aceleración en los ejes X, Y y Z en m/s². En reposo, sobre una mesa, la lectura incluye la gravedad terrestre y la magnitud ronda 9.8 m/s². Al mover el teléfono, la aceleración cambia y la magnitud se aleja de ese valor. El giroscopio mide la velocidad angular en grados por segundo y complementa la orientación, pero no es necesario para detectar movimiento.'),
  p('@capacitor/motion entrega acceleration y accelerationIncludingGravity. No son lo mismo: la primera intenta excluir la gravedad y la segunda la incluye. En Android, el sensor bruto suele incluirla; la aplicación indica cuál está usando y calcula la magnitud con el vector disponible. También muestra pico, número de muestras e intervalo, y advierte si el sensor no entrega datos en seis segundos.'),
  p('La orientación alpha del evento de orientación no garantiza el rumbo absoluto al norte; puede ser relativa al inicio de la sesión y variar según el dispositivo. Por eso no se usa como brújula en esta actividad.'),
  h2('2.6 Precisiones frente al material de apoyo'),
  table(
    ['Afirmación de la guía', 'Contraste técnico', 'Consecuencia en Nova Market'],
    [
      ['Los permisos de ubicación empiezan en Android 10.', 'Los permisos en tiempo de ejecución existen desde Android 6 (API 23); Android 10 añadió el acceso en segundo plano.', 'Se solicitan permisos en ejecución y se explica el caso de denegación.'],
      ['La alta precisión garantiza el uso exclusivo del GPS.', 'Android puede combinar GPS, Wi-Fi, red móvil y sensores; la fuente efectiva no se controla desde la app.', 'Se muestra accuracy y se usa como margen de error.'],
      ['acceleration y accelerationIncludingGravity son equivalentes.', 'La segunda incluye la gravedad; la primera intenta compensarla.', 'La interfaz indica qué vector se está mostrando.'],
      ['alpha representa el rumbo absoluto al norte.', 'alpha es relativo y depende del dispositivo y de la sesión.', 'No se usa como brújula ni para el geofencing.'],
      ['watchPosition() permite rastrear en segundo plano.', 'El rastreo se detiene o queda limitado cuando la app pasa a segundo plano; se requiere un servicio en primer plano.', 'El alcance se limita a primer plano y se documenta.'],
      ['El acelerómetro siempre está disponible.', 'Algunos equipos o WebView no exponen el sensor.', 'Se informa el fallo tras seis segundos sin lecturas.'],
    ],
    [2900, 3700, 3300],
  ),
);

cuerpo.push(
  h1('3. Cuadro comparativo'),
  h2('3.1 Alternativas para obtener la ubicación'),
  table(
    ['Alternativa', 'Ventajas', 'Limitaciones', 'Decisión'],
    [
      ['API web del navegador (navigator.geolocation)', 'Estándar, sin dependencias nativas.', 'Permisos y precisión dependen del WebView; menos control del ciclo de vida.', 'No se usa en el APK.'],
      ['Plugin @capacitor/geolocation', 'API tipada, permisos nativos, watchPosition y clearWatch; funciona en Android e iOS.', 'Requiere declarar permisos y probar en dispositivo.', 'Seleccionado.'],
      ['LocationManager nativo en Java', 'Control total de proveedores y frecuencia.', 'Más código específico de Android y mantenimiento.', 'No se necesita para esta unidad.'],
    ],
    [2500, 3000, 2900, 1500],
  ),
  h2('3.2 Alternativas para el mapa'),
  table(
    ['Alternativa', 'Ventajas', 'Limitaciones', 'Decisión'],
    [
      ['Leaflet + OpenStreetMap', 'Código abierto, sin clave de API, marcadores y círculos sencillos.', 'Los mosaicos requieren internet y atribución.', 'Seleccionado.'],
      ['Google Maps SDK', 'Cartografía detallada y servicios adicionales.', 'Requiere clave, cuenta y cuotas; más peso nativo.', 'No se usa.'],
      ['Mapa estático propio', 'Sin dependencias externas.', 'No permite desplazamiento ni actualización en tiempo real.', 'Descartado.'],
    ],
    [2500, 3000, 2900, 1500],
  ),
  h2('3.3 Alternativas para el geofencing'),
  table(
    ['Alternativa', 'Ventajas', 'Limitaciones', 'Decisión'],
    [
      ['Haversine en la aplicación', 'Transparente, sin servicios externos, funciona sin internet y se puede probar.', 'Solo primer plano; el usuario debe tener la app abierta.', 'Seleccionado.'],
      ['Android Geofencing API', 'Notificaciones en segundo plano y gestión del sistema.', 'Depende de Google Play Services y de permisos adicionales.', 'No se usa.'],
      ['Comparación de coordenadas sin distancia', 'Muy simple.', 'No representa un radio real ni la precisión.', 'Descartado.'],
    ],
    [2500, 3000, 2900, 1500],
  ),
  h2('3.4 Sensores'),
  table(
    ['Sensor', 'Magnitud', 'Uso en la actividad'],
    [
      ['Acelerómetro', 'Aceleración lineal en m/s², con gravedad en la lectura bruta.', 'Ejes X/Y/Z, magnitud, pico y detección de movimiento.'],
      ['Giroscopio', 'Velocidad angular en °/s.', 'No es obligatorio; se menciona como complemento.'],
    ],
    [2200, 3600, 4100],
  ),
);

cuerpo.push(
  h1('4. Planificación y desarrollo'),
  h2('4.1 Requisitos y casos de uso'),
  p('La unidad se organizó en ocho requisitos verificables. Cada uno tiene una implementación concreta y una evidencia asociada, de modo que la revisión no dependa solo de una impresión visual.'),
  table(
    ['Requisito', 'Implementación', 'Evidencia'],
    [
      ['R1. Mostrar latitud, longitud y precisión reales.', 'UbicacionService.obtener() y panel de lectura.', 'Captura 5.1'],
      ['R2. Mapa con marcador del usuario.', 'MapaComponent con Leaflet y OpenStreetMap.', 'Captura 5.2'],
      ['R3. Rastreo continuo y liberación del observador.', 'watchPosition() y clearWatch() en el servicio.', 'Captura 5.3'],
      ['R4. Permisos denegados y recuperación.', 'checkPermissions, requestPermissions y mensaje con pasos.', 'Captura 5.7'],
      ['R5. Ubicación desactivada o sin señal.', 'Traducción de errores del plugin y timeout propio.', 'Captura 5.8'],
      ['R6. Geofencing por radio.', 'Haversine, radio configurable y margen de precisión.', 'Capturas 5.4 y 5.5'],
      ['R7. Sensor de movimiento.', '@capacitor/motion con ejes, magnitud, pico y muestras.', 'Captura 5.6'],
      ['R8. Interfaz integrada en Nova Market.', 'Pestañas Catálogo, Carrito, Ubicación y Sensores.', 'Capturas 5.1 a 5.6'],
    ],
    [2600, 4200, 3100],
  ),
  h2('4.2 Arquitectura y archivos'),
  p('El proyecto conserva la estructura de Nova Market y añade una carpeta ubicacion. La lógica de cálculo se separó de Angular y de Capacitor para poder probarla con Vitest sin emulador.'),
  table(
    ['Archivo', 'Responsabilidad'],
    [
      ['ubicacion/geo.ts', 'Haversine, clasificación dentro/fuera/indeterminado, formato de coordenadas y mensajes de error.'],
      ['ubicacion/geolocation.service.ts', 'Permisos, lectura puntual, watchPosition, clearWatch, timeout y errores.'],
      ['ubicacion/motion.service.ts', 'Acelerómetro, magnitud, pico, muestras y vigilancia de ausencia de datos.'],
      ['ubicacion/mapa.component.ts', 'Inicialización de Leaflet, marcador, círculo de precisión y perímetro.'],
      ['src/app/app.component.ts', 'Estado de las pantallas, zona persistida, distancia y eventos.'],
      ['src/app/app.component.html', 'Interfaz de catálogo, carrito, ubicación y sensores.'],
      ['android/.../AndroidManifest.xml', 'Permisos de ubicación e internet; hardware opcional.'],
      ['pruebas/geo.test.ts', '16 pruebas de distancia, geofencing, errores y formato.'],
    ],
    [3400, 6500],
  ),
  h2('4.3 Flujo de permisos y manejo de errores'),
  p('Al abrir la pantalla de ubicación, la aplicación consulta el estado del permiso sin abrir diálogos. Cuando el usuario pulsa Obtener mi ubicación, se solicita el permiso si aún está pendiente. Si se concede, se lanza una lectura de alta precisión; si se deniega, no se intenta engañar al usuario con una posición inventada.'),
  p('Los errores se traducen a tres casos principales y uno genérico. Cada mensaje explica qué ocurrió y qué debe hacer el usuario, en lugar de mostrar el código técnico del plugin.'),
  table(
    ['Código', 'Causa', 'Mensaje en la app', 'Recuperación'],
    [
      ['1', 'Permiso denegado por el usuario o por la política del sistema.', 'Permiso de ubicación denegado.', 'Ajustes → Aplicaciones → Nova Market VI → Permisos → Ubicación → Permitir.'],
      ['2', 'Ubicación del sistema apagada o sin señal.', 'Ubicación desactivada o sin señal.', 'Activar la ubicación y salir a un espacio abierto.'],
      ['3', 'El tiempo de espera se agotó.', 'La lectura tardó demasiado.', 'Esperar unos segundos y reintentar.'],
      ['0', 'Error no clasificado.', 'No se pudo obtener la ubicación.', 'Revisar permisos y ubicación del sistema.'],
    ],
    [900, 2800, 3000, 3200],
  ),
  h2('4.4 Mapa y rastreo continuo'),
  p('El mapa se crea cuando la pestaña Ubicación se muestra, porque Leaflet necesita un contenedor visible con altura. Se añade una capa de mosaicos de OpenStreetMap, un control de escala y dos marcadores: uno para el usuario y otro para el punto de retiro. Alrededor del usuario se dibuja un círculo con el radio de precisión; alrededor del punto de retiro, un círculo con el radio configurado.'),
  p('La primera lectura encuadra el mapa para que se vean ambos puntos. Después, el botón Centrar mapa vuelve a la posición actual. El rastreo usa watchPosition() con alta precisión y un máximo de edad de un segundo; cada lectura actualiza las coordenadas, la precisión, el marcador y el estado del geofencing. Al pulsar Detener rastreo, o al destruirse el componente, se llama a clearWatch() para liberar el observador y evitar consumo innecesario de batería.'),
  p('La app permanece en primer plano durante la prueba. Si el usuario cambia de aplicación, Android puede pausar las actualizaciones; la interfaz no promete un rastreo en segundo plano que no está implementado.'),
  h2('4.5 Geofencing con margen de precisión'),
  p('La zona de retiro se guarda en el almacenamiento local del dispositivo. Inicialmente contiene un punto de demostración en Mao, Valverde, con un radio de 150 m. El usuario puede usar su ubicación actual como punto de retiro, cambiar el radio entre 20 y 2000 m, escribir coordenadas manualmente o restaurar la tienda.'),
  p('La distancia se calcula con Haversine. La clasificación es: dentro si la distancia más la precisión no supera el radio; fuera si la distancia menos la precisión supera el radio; indeterminado si el margen cruza el borde. Esta última condición es importante: con una precisión de 40 m y un radio de 30 m, sería incorrecto afirmar que el usuario está fuera cuando la incertidumbre cubre el perímetro.'),
  p('Cada cambio de estado se registra en un historial con la hora. El carrito muestra la distancia y el estado actuales, de modo que la ubicación se integra en el flujo de compra y no queda como una pantalla aislada.'),
  h2('4.6 Acelerómetro y detección de movimiento'),
  p('La pantalla Sensores inicia un listener de @capacitor/motion. Cada evento entrega los ejes X, Y y Z, el intervalo y la marca de tiempo. La aplicación calcula la magnitud con Math.hypot, actualiza el pico y el número de muestras, y compara la desviación respecto a la gravedad con un umbral de 1.5 m/s² para indicar si hay movimiento.'),
  p('Si el sensor no existe o el WebView no lo expone, el listener puede no entregar ningún evento. Para no dejar la pantalla en un estado ambiguo, un vigilante de seis segundos comprueba si llegaron muestras y, si no, informa que el dispositivo no entregó lecturas y detiene el sensor.'),
  h2('4.7 Decisiones de estabilidad y privacidad'),
  bullet('No se generan coordenadas ni lecturas falsas. Si no hay GPS, la app lo dice.'),
  bullet('El observador de ubicación y el listener del sensor se retiran al detener la función y al destruir el componente.'),
  bullet('La zona de retiro se guarda solo en el dispositivo; no se envía a ningún servidor.'),
  bullet('Los mosaicos del mapa se solicitan a OpenStreetMap, lo que implica revelar la IP del dispositivo a ese servicio; el resto de la lógica funciona sin conexión.'),
  bullet('El hardware GPS y el acelerómetro se declaran como no obligatorios para que la app pueda instalarse en equipos que no los tengan y explicar la limitación.'),
);

cuerpo.push(
  h1('5. Evidencias de la aplicación', true),
  p('Las capturas se tomaron en un Xiaomi Redmi Note 9 Pro con Android 12, con el APK de depuración instalado y la ubicación del sistema activa. No provienen del emulador ni de la vista web. En cada imagen se indica qué requisito demuestra. El punto de retiro y su radio son configurables en la app; la posición del usuario siempre es una lectura real del dispositivo.'),
  h2('5.1 Lectura de latitud, longitud y precisión'),
  ...await captura('01_ubicacion.png', 'Figura 1. Lectura real del GPS: latitud, longitud, precisión y hora.'),
  p('La pantalla muestra la latitud y la longitud con seis decimales, la precisión horizontal en metros y la hora de la última lectura. El contador de lecturas y el estado del rastreo permiten distinguir una lectura puntual de una actualización continua.'),
  h2('5.2 Mapa con marcador y zona de retiro'),
  ...await captura('02_mapa.png', 'Figura 2. Leaflet y OpenStreetMap con el marcador del usuario, el círculo de precisión y el perímetro de retiro.'),
  p('El marcador azul representa la posición del usuario y el círculo azul su precisión. El marcador naranja y el círculo verde representan el punto de retiro y su radio. La atribución a OpenStreetMap es visible en la esquina inferior derecha.'),
  h2('5.3 Rastreo continuo'),
  ...await captura('03_rastreo.png', 'Figura 3. Rastreo activo con watchPosition(): las lecturas y las coordenadas se actualizan.'),
  p('Con el rastreo activo, el contador de lecturas aumenta y el mapa se mueve con cada actualización. El botón cambia a Detener rastreo, que ejecuta clearWatch().'),
  h2('5.4 Geofencing: dentro de la zona'),
  ...await captura('04_geofencing_dentro.png', 'Figura 4. Estado «Dentro de la zona» con la distancia calculada por Haversine.'),
  p('La distancia entre la posición y el punto de retiro es menor que el radio, incluso considerando la precisión. El historial registra la entrada y el carrito puede consultar el mismo estado.'),
  h2('5.5 Geofencing: fuera de la zona'),
  ...await captura('05_geofencing_fuera.png', 'Figura 5. Estado «Fuera de la zona» al quedar fuera del perímetro de retiro.'),
  p('Para demostrar el límite lógico sin recorrer una distancia larga, se desplazó el punto de retiro configurado unos 400 m (0,0036° de latitud) manteniendo la misma lectura GPS real del teléfono. La distancia calculada con Haversine pasó a superar el radio y el estado cambió a «Fuera de la zona»; después se restauró el punto a la ubicación real. El historial conserva ambos cambios. No se modificó ni se simuló ninguna coordenada del dispositivo.'),
  h2('5.6 Acelerómetro'),
  ...await captura('06_sensor.png', 'Figura 6. Acelerómetro activo: ejes X, Y y Z, magnitud, pico y muestras.'),
  p('Con el teléfono en movimiento, los ejes y la magnitud cambian respecto al reposo. La pantalla indica si el vector incluye la gravedad y cuántas muestras se han recibido.'),
  h2('5.7 Permiso denegado'),
  ...await captura('07_permiso_denegado.png', 'Figura 7. Manejo del permiso denegado con instrucciones para recuperarlo.'),
  p('La aplicación no inventa una ubicación: explica que el permiso fue denegado y señala la ruta exacta en los ajustes de Android para concederlo de nuevo.'),
  h2('5.8 Ubicación desactivada o sin señal'),
  ...await captura('08_ubicacion_desactivada.png', 'Figura 8. Manejo de la ubicación apagada o de la falta de señal.'),
  p('Cuando la ubicación del sistema está apagada, la app informa el problema y pide activarla. El mismo tratamiento cubre la falta de señal y el tiempo de espera agotado.'),
);

cuerpo.push(
  h1('6. Verificación y pruebas'),
  h2('6.1 Pruebas automatizadas'),
  p('Se ejecutaron 16 pruebas con Vitest sobre la lógica pura. No sustituyen la prueba en el teléfono, pero permiten comprobar la fórmula, los límites del geofencing y la traducción de errores.'),
  table(
    ['Grupo', 'Qué comprueba', 'Resultado'],
    [
      ['Haversine', 'Mismo punto, distancia conocida, simetría y un grado de latitud.', '4/4 aprobadas'],
      ['Geofencing', 'Dentro, fuera, borde indeterminado, radio inválido y precisión enorme.', '5/5 aprobadas'],
      ['Errores', 'Permisos, ubicación apagada, timeout, mensaje del sistema y código desconocido.', '5/5 aprobadas'],
      ['Formato', 'Hemisferios y distancias en metros o kilómetros.', '2/2 aprobadas'],
    ],
    [2200, 5600, 2100],
  ),
  h2('6.2 Pruebas en el dispositivo'),
  p('La verificación física se realizó con el APK instalado en el Redmi Note 9 Pro. La tabla resume las comprobaciones y el resultado observado.'),
  table(
    ['Prueba', 'Resultado', 'Observación'],
    [
      ['Instalación y arranque del APK', 'Aprobada', 'Nova Market VI abre el catálogo sin errores.'],
      ['Solicitud de permiso de ubicación', 'Aprobada', 'Android muestra el diálogo y la app continúa al concederlo.'],
      ['Lectura de latitud, longitud y precisión', 'Aprobada', 'Se muestran valores reales y la hora de la lectura.'],
      ['Mapa y marcador', 'Aprobada', 'Los mosaicos cargan con internet y el marcador coincide con la posición.'],
      ['Rastreo continuo y detención', 'Aprobada', 'Las lecturas aumentan y se detienen al pulsar Detener.'],
      ['Geofencing dentro y fuera', 'Aprobada', 'El estado cambia al quedar fuera del perímetro configurado y se registra en el historial.'],
      ['Acelerómetro', 'Aprobada', 'Los ejes y la magnitud cambian al mover el teléfono.'],
      ['Permiso denegado', 'Aprobada', 'La app muestra el mensaje y la ruta de recuperación.'],
      ['Ubicación desactivada', 'Aprobada', 'La app informa la causa y permite reintentar.'],
    ],
    [3300, 1600, 5000],
  ),
  h2('6.3 Limitaciones observadas'),
  p('La prueba de «fuera de la zona» no implicó caminar cientos de metros: se mantuvo la lectura GPS real y se reubicó el punto de retiro configurable, que es la parte virtual del geofencing. La primera lectura en interiores puede tardar y llegar con precisión de decenas de metros. El mapa depende de internet para los mosaicos, aunque la lógica de ubicación y distancia funciona sin conexión. El rastreo se detiene cuando la app pasa a segundo plano porque no se implementó un servicio en primer plano. El acelerómetro entrega la gravedad en la lectura bruta de Android, por lo que la magnitud en reposo no es cero.'),
);

cuerpo.push(
  h1('7. Video de funcionamiento'),
  p('El video muestra la aplicación instalada en el teléfono, con GPS y acelerómetro reales. Recorre el catálogo, la lectura de latitud, longitud y precisión, el mapa con el marcador y la zona de retiro, el rastreo continuo, el geofencing dentro y fuera de la zona, el carrito con la distancia al punto de retiro y el acelerómetro en reposo y en movimiento.'),
  new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { after: 130, line: 360 },
    children: [
      new TextRun({ text: 'Enlace del video (reproducción directa): ', font: 'Arial', size: 24, bold: true }),
      link('NovaMarket_AP6_demo.mp4', 'https://cdn.jsdelivr.net/gh/ZauDz/Nova_Market@main/AP6/Video/NovaMarket_AP6_demo.mp4'),
    ],
  }),
  new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { after: 130, line: 360 },
    children: [
      new TextRun({ text: 'Copia en el repositorio: ', font: 'Arial', size: 24, bold: true }),
      link('https://github.com/ZauDz/Nova_Market/blob/main/AP6/Video/NovaMarket_AP6_demo.mp4', 'https://github.com/ZauDz/Nova_Market/blob/main/AP6/Video/NovaMarket_AP6_demo.mp4'),
    ],
  }),
  p('Duración: 2 minutos y 06 segundos, dentro del rango de 2 a 3 minutos solicitado. El video se grabó en el teléfono Redmi Note 9 Pro con el APK instalado y muestra el permiso de ubicación concedido, el GPS y el acelerómetro reales; los estados de permiso denegado y de ubicación desactivada se evidencian en las capturas 07 y 08.'),
);

cuerpo.push(
  h1('8. Conclusiones'),
  p('La integración de ubicación y sensores en Nova Market permitió convertir una función técnica en una decisión de negocio: confirmar que el cliente está en la zona de retiro. El plugin de Capacitor resolvió el acceso al GPS sin escribir código nativo, y Leaflet aportó una representación clara sin depender de una clave de API.'),
  p('El aprendizaje principal fue tratar la incertidumbre como parte del problema. Una coordenada sin precisión puede parecer correcta y producir decisiones falsas. Agregar el margen de error al geofencing y mostrar el estado «borde sin confirmar» hace que la aplicación sea más honesta y más útil que una simple comparación de distancias.'),
  p('También fue importante separar la lógica de la interfaz. Las funciones de Haversine y clasificación se probaron sin dispositivo, mientras que el GPS y el acelerómetro se verificaron en el teléfono. Esa división permitió detectar errores de cálculo antes de la prueba física y documentar con claridad qué se probó en cada nivel.'),
  p('Como trabajo futuro se puede añadir un servicio en primer plano para el rastreo continuo, notificaciones al entrar o salir de la zona, un histórico de pedidos asociado a la ubicación y una validación del perímetro contra la dirección registrada por el cliente.'),
);

cuerpo.push(
  h1('9. Referencias'),
  referencia('Capacitor. (2026). Geolocation API.', 'https://capacitorjs.com/docs/apis/geolocation'),
  referencia('Capacitor. (2026). Motion API.', 'https://capacitorjs.com/docs/apis/motion'),
  referencia('Leaflet. (2026). Leaflet API reference.', 'https://leafletjs.com/reference.html'),
  referencia('OpenStreetMap contributors. (2026). Copyright and license.', 'https://www.openstreetmap.org/copyright'),
  referencia('W3C. (2025). DeviceOrientation Event Specification.', 'https://www.w3.org/TR/orientation-event/'),
  referencia('Android Developers. (2026). Request location permissions.', 'https://developer.android.com/develop/sensors-and-location/location/permissions'),
  referencia('Android Developers. (2026). Sensors overview.', 'https://developer.android.com/develop/sensors-and-location/sensors/sensors_overview'),
  referencia('Sinnott, R. W. (1984). Virtues of the Haversine. Sky and Telescope, 68(2), 159.', 'https://www.movable-type.co.uk/scripts/latlong.html'),
);

/* ------------------------------------------------------------------ */
/* Documento                                                           */
/* ------------------------------------------------------------------ */

const doc = new Document({
  creator: 'Zaury Jose Diaz Hiraldo',
  title: 'Nova Market · Unidad VI · Servicios de Localización y Sensores',
  description: 'Informe de la Unidad VI: GPS, mapas, geofencing y acelerómetro.',
  features: { updateFields: true },
  styles: {
    default: {
      document: {
        run: { font: 'Arial', size: 24, color: '000000' },
        paragraph: { spacing: { line: 360, after: 130 }, alignment: AlignmentType.JUSTIFIED },
      },
    },
    paragraphStyles: [
      {
        id: 'Heading1', name: 'heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: 'Arial', size: 28, bold: true, color: '000000' },
        paragraph: { spacing: { before: 260, after: 180, line: 360 }, alignment: AlignmentType.LEFT, outlineLevel: 0 },
      },
      {
        id: 'Heading2', name: 'heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: 'Arial', size: 24, bold: true, color: '000000' },
        paragraph: { spacing: { before: 220, after: 100, line: 360 }, alignment: AlignmentType.LEFT, outlineLevel: 1 },
      },
      {
        id: 'TOC1', name: 'toc 1', basedOn: 'Normal', next: 'Normal',
        run: { font: 'Arial', size: 22, bold: true, color: '000000' },
        paragraph: { spacing: { before: 100, after: 40, line: 300 }, alignment: AlignmentType.LEFT },
      },
      {
        id: 'TOC2', name: 'toc 2', basedOn: 'Normal', next: 'Normal',
        run: { font: 'Arial', size: 21, color: '000000' },
        paragraph: { spacing: { after: 30, line: 300 }, indent: { left: 340 }, alignment: AlignmentType.LEFT },
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1000, right: 1000, bottom: 1000, left: 1000, header: 420, footer: 420 },
          borders: {
            pageBorders: { display: 'firstPage', offsetFrom: 'page' },
            pageBorderTop: { style: 'threeDEngrave', size: 36, space: 24, color: AZUL },
            pageBorderLeft: { style: 'threeDEngrave', size: 36, space: 24, color: AZUL },
            pageBorderBottom: { style: 'threeDEmboss', size: 36, space: 24, color: AZUL },
            pageBorderRight: { style: 'threeDEmboss', size: 36, space: 24, color: AZUL },
          },
        },
      },
      children: portada,
    },
    {
      properties: {
        type: 'nextPage',
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1000, right: 1000, bottom: 1000, left: 1000, header: 420, footer: 420 },
        },
      },
      footers: { default: footer },
      children: [...indice, ...cuerpo],
    },
  ],
});

await mkdir(output, { recursive: true });
const destino = path.join(output, 'AP6_Diaz_Zaury.docx');
await writeFile(destino, await Packer.toBuffer(doc));
console.log('DOCX generado:', destino);
