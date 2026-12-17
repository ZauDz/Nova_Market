import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.novamarket.ap6',
  appName: 'Nova Market VI',
  webDir: 'www',
  // El contenido se empaqueta dentro del APK: catálogo, carrito y lógica GPS
  // funcionan sin internet. Solo los mosaicos de OpenStreetMap se descargan.
};
export default config;
