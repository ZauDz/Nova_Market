import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonApp, IonHeader, IonToolbar, IonTitle, IonContent, IonSpinner } from '@ionic/angular';
import { NetworkBannerComponent } from '../../detector_red/network-banner.component';
import { OfflineService } from '../../modo_offline/offline.service';
import { CATALOG } from '../../modo_offline/catalog';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, IonApp, IonHeader, IonToolbar, IonTitle, IonContent, IonSpinner, NetworkBannerComponent],
  templateUrl: './app.component.html',
})
export class AppComponent {
  readonly offline = inject(OfflineService);
  readonly catalog = CATALOG;
  readonly screen = signal<'catalog' | 'cart' | 'sync'>('catalog');
  readonly busy = signal(false);
  note = '';
  apiUrl = '';
  constructor() { void this.offline.init().then(() => this.apiUrl = this.offline.state().apiUrl); }
  quantity(id: string) { return this.offline.state().cart.find(p => p.productId === id)?.quantity ?? 0; }
  money(amount: number) { return 'RD$ ' + amount.toLocaleString('en-US'); }
  name(id: string) { return this.catalog.find(p => p.id === id)?.name ?? id; }
  async change(id: string, quantity: number) {
    this.busy.set(true);
    try { await this.offline.quantity(id, quantity); } finally { this.busy.set(false); }
  }
  async save() {
    this.busy.set(true);
    try {
      if (await this.offline.saveOrder(this.note)) { this.note = ''; this.screen.set('sync'); }
    } finally { this.busy.set(false); }
  }
}
