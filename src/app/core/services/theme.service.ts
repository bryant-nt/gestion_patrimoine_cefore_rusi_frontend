import { Injectable, signal } from '@angular/core';

/** Thème clair / sombre mémorisé. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly sombre = signal(localStorage.getItem('cefore.theme') === 'sombre');

  constructor() {
    this.appliquer();
  }

  basculer(): void {
    this.sombre.update(v => !v);
    localStorage.setItem('cefore.theme', this.sombre() ? 'sombre' : 'clair');
    this.appliquer();
  }

  private appliquer(): void {
    document.documentElement.classList.toggle('dark-theme', this.sombre());
  }
}
