import { Directive, Input, TemplateRef, ViewContainerRef, effect, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

/** Affiche l'élément seulement si l'utilisateur possède l'une des permissions : *appPerm="'PIECES_COMPTABLES_CREER'". */
@Directive({ selector: '[appPerm]', standalone: true })
export class HasPermDirective {
  private tpl = inject(TemplateRef<unknown>);
  private vcr = inject(ViewContainerRef);
  private auth = inject(AuthService);
  private codes = signal<string[]>([]);
  private affiche = false;

  @Input() set appPerm(v: string | string[] | null | undefined) {
    this.codes.set(!v ? [] : Array.isArray(v) ? v : [v]);
  }

  constructor() {
    effect(() => {
      this.auth.user();
      const ok = this.codes().length === 0 || this.auth.hasAny(...this.codes());
      if (ok && !this.affiche) {
        this.vcr.createEmbeddedView(this.tpl);
        this.affiche = true;
      } else if (!ok && this.affiche) {
        this.vcr.clear();
        this.affiche = false;
      }
    });
  }
}
