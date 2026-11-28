import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

/** Envoie au backend (journaux_applicatifs) les erreurs survenues dans le navigateur. */
@Injectable({ providedIn: 'root' })
export class ClientLogService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private derniers: number[] = [];

  envoyer(niveau: 'INFO' | 'WARN' | 'ERROR' | 'FATAL', evenement: string, message: string, stack?: string, correlationId?: string): void {
    const maintenant = Date.now();
    this.derniers = this.derniers.filter(t => maintenant - t < 60000);
    if (this.derniers.length >= 20) { return; }
    this.derniers.push(maintenant);
    const corps = {
      niveau, evenement, message: (message || '').slice(0, 4000), composant: 'frontend-angular', route: this.router.url?.slice(0, 500),
      stackTrace: stack?.slice(0, 8000), correlationId, version: environment.version,
      contexte: JSON.stringify({ navigateur: navigator.userAgent, langue: navigator.language }).slice(0, 2000)
    };
    this.http.post(`${environment.apiUrl}/api/v1/journaux/client`, corps).subscribe({ error: () => void 0 });
  }
}
