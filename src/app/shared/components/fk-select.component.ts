import { Component, Input, OnInit, forwardRef, inject, signal } from '@angular/core';
import { ControlValueAccessor, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { debounceTime, distinctUntilChanged, switchMap, of, catchError } from 'rxjs';
import { OptionsService } from '../../core/services/options.service';
import { OptionItem } from '../../core/metadata/resource.model';
import { Params } from '../../core/api/api.service';

/** Sélecteur de clé étrangère avec recherche (autocomplete) ; la valeur est l'identifiant. */
@Component({
  selector: 'app-fk-select',
  standalone: true,
  imports: [ReactiveFormsModule, MatAutocompleteModule, MatFormFieldModule, MatInputModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FkSelectComponent), multi: true }],
  template: `
    <mat-form-field [appearance]="appearance" class="w-full" [subscriptSizing]="dense ? 'dynamic' : 'fixed'">
      <mat-label>{{ label }}</mat-label>
      <input matInput [formControl]="saisie" [matAutocomplete]="auto" [required]="required" (blur)="toucher()" [placeholder]="placeholder">
      @if (chargement()) { <mat-spinner matSuffix diameter="16"></mat-spinner> }
      @if (valeur !== null && !desactive) {
        <button mat-icon-button matSuffix type="button" (click)="effacer()" aria-label="Effacer"><mat-icon>close</mat-icon></button>
      }
      <mat-autocomplete #auto="matAutocomplete" (optionSelected)="choisir($event)" [displayWith]="afficher">
        @for (o of options(); track o.id) {
          <mat-option [value]="o"><span class="opt-code">{{ o.code }}</span> {{ o.code && o.libelle && o.code !== o.libelle ? o.libelle : (o.code ? '' : o.libelle) }}</mat-option>
        }
        @if (!chargement() && options().length === 0) { <mat-option disabled>Aucun résultat</mat-option> }
      </mat-autocomplete>
      @if (hint) { <mat-hint>{{ hint }}</mat-hint> }
    </mat-form-field>`,
  styles: [`.w-full { width:100%; } .opt-code { font-weight:600; color:var(--accent); margin-right:4px; }`]
})
export class FkSelectComponent implements ControlValueAccessor, OnInit {
  @Input({ required: true }) table!: string;
  @Input() label = '';
  @Input() required = false;
  @Input() hint?: string;
  @Input() filtres?: Params;
  @Input() placeholder = 'Rechercher…';
  @Input() appearance: 'fill' | 'outline' = 'outline';
  @Input() dense = false;

  private opts = inject(OptionsService);
  readonly options = signal<OptionItem[]>([]);
  readonly chargement = signal(false);
  saisie = new FormControl<string | OptionItem>('');
  valeur: number | null = null;
  desactive = false;
  private onChange: (v: number | null) => void = () => void 0;
  private onTouched: () => void = () => void 0;

  afficher = (o: OptionItem | string | null): string => typeof o === 'string' ? o : this.opts.libelle(o);

  ngOnInit(): void {
    this.saisie.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap(v => {
        if (typeof v !== 'string') { return of(this.options()); }
        if (v === '' && this.valeur !== null) { this.valeur = null; this.onChange(null); }
        this.chargement.set(true);
        return this.opts.rechercher(this.table, v, this.filtres).pipe(catchError(() => of([])));
      })
    ).subscribe(l => { this.options.set(l); this.chargement.set(false); });
    // Chargement initial des options SANS passer par valueChanges : sinon cette première émission (différée de 250 ms)
    // arrivait après writeValue() et remettait à null la valeur d'un enregistrement chargé.
    this.chargement.set(true);
    this.opts.rechercher(this.table, '', this.filtres).pipe(catchError(() => of([])))
      .subscribe(l => { this.options.set(l); this.chargement.set(false); });
  }

  choisir(e: MatAutocompleteSelectedEvent): void {
    const o = e.option.value as OptionItem;
    this.valeur = o.id;
    this.onChange(o.id);
  }

  effacer(): void {
    this.valeur = null;
    this.saisie.setValue('');
    this.onChange(null);
  }

  toucher(): void {
    this.onTouched();
    if (typeof this.saisie.value === 'string' && this.saisie.value !== '' && this.valeur === null) {
      this.saisie.setValue('', { emitEvent: false });
    }
  }

  writeValue(v: number | null): void {
    this.valeur = v ?? null;
    if (v === null || v === undefined) {
      this.saisie.setValue('', { emitEvent: false });
      return;
    }
    this.opts.resoudre(this.table, [v]).subscribe(() =>
      this.saisie.setValue({ id: v, libelle: this.opts.texte(this.table, v) } as OptionItem, { emitEvent: false }));
  }

  registerOnChange(fn: (v: number | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void {
    this.desactive = d;
    if (d) { this.saisie.disable({ emitEvent: false }); } else { this.saisie.enable({ emitEvent: false }); }
  }
}
