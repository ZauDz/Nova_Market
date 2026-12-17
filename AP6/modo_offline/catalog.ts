// Semilla e imágenes incluidas en el APK: el primer arranque no exige internet.
export const CATALOG = [
  { id: 'mochila', name: 'Mochila Urbana', category: 'Mochilas', price: 1250, detail: '18 litros · Poliéster resistente al agua', image: 'assets/mochila.svg' },
  { id: 'botella', name: 'Botella térmica', category: 'Botellas', price: 650, detail: '750 ml · Acero inoxidable', image: 'assets/botella.svg' },
] as const;
export interface CartLine { productId: string; quantity: number; }
export interface Order {
  id: string;
  createdAt: string;
  items: CartLine[];
  note: string;
  total: number;
  status: 'pending' | 'synced';
  receipt?: string;
  receivedAt?: string;
}
export interface LocalState {
  version: 1;
  cart: CartLine[];
  orders: Order[];
  apiUrl: string;
}
export interface Acknowledgement {
  id: string;
  receipt: string;
  receivedAt: string;
  total: number;
}
export function total(items: CartLine[]): number {
  return items.reduce((sum, item) => sum + (CATALOG.find(p => p.id === item.productId)?.price ?? 0) * item.quantity, 0);
}
