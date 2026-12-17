import { Component, computed, inject } from '@angular/core';
import { NetworkService } from './network.service';

@Component({
  selector: 'app-network-banner',
  standalone: true,
  template: `
    <div class="banner" [class.offline]="network.status()?.connected === false"
         [class.unknown]="!network.status()" role="status" aria-live="polite">
      <span class="dot"></span><strong>{{ label() }}</strong>
      <span class="type">{{ type() }}</span>
    </div>
    @if (network.error()) { <p role="alert">{{ network.error() }}</p> }
  `,
  styles: [`
    .banner{display:flex;align-items:center;gap:10px;padding:11px 20px;background:#dfefe6;color:#174c35;font-size:14px}
    .offline{background:#fff0d4;color:#734b0a}.unknown{background:#e9eceb;color:#46544b}
    .dot{width:9px;height:9px;border-radius:50%;background:currentColor}
    .type{margin-left:auto;font-size:12px}p{padding:8px 20px;background:#ffebe8;margin:0}
  `],
})
export class NetworkBannerComponent {
  readonly network = inject(NetworkService);
  readonly label = computed(() => this.network.status() === null ? 'Comprobando red…' :
    this.network.status()!.connected ? 'En linea' : 'Sin conexion');
  readonly type = computed(() => {
    const type = this.network.status()?.connectionType;
    return type === 'wifi' ? 'WiFi' : type === 'cellular' ? 'Datos móviles' :
      type === 'none' ? 'Modo offline' : 'Tipo no disponible';
  });
}
