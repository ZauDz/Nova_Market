import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.novamarket.ap4',
  appName: 'Nova Market',
  webDir: 'www',
  // El contenido se empaqueta dentro del APK: arranca incluso en modo avión.
  // HTTP se habilita solamente en el manifiesto debug para la API de laboratorio.
};
export default config;
