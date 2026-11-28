import { Pipe, PipeTransform } from '@angular/core';

const FMT2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const FMT0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Formate un montant à la française (espaces fines, 2 décimales). */
@Pipe({ name: 'montant', standalone: true })
export class MontantPipe implements PipeTransform {
  transform(v: unknown, decimales = 2, vide = ''): string {
    if (v === null || v === undefined || v === '') { return vide; }
    const n = Number(v);
    if (isNaN(n)) { return String(v); }
    return (decimales === 0 ? FMT0 : FMT2).format(n);
  }
}

export function formatMontant(v: unknown, decimales = 2): string {
  return new MontantPipe().transform(v, decimales);
}

/** Montant abrégé pour les cartes (12,5 M). */
export function abreger(v: unknown): string {
  const n = Number(v ?? 0);
  if (isNaN(n)) { return '—'; }
  const a = Math.abs(n);
  if (a >= 1e9) { return (n / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' Md'; }
  if (a >= 1e6) { return (n / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' M'; }
  if (a >= 1e3) { return (n / 1e3).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' k'; }
  return n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
}
