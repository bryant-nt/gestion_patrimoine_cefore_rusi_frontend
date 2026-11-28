import { Pipe, PipeTransform } from '@angular/core';

/** Affiche une date ISO (yyyy-MM-dd ou date-heure) au format français. */
@Pipe({ name: 'dateFr', standalone: true })
export class DateFrPipe implements PipeTransform {
  transform(v: unknown, avecHeure = false): string {
    return formatDateFr(v, avecHeure);
  }
}

export function formatDateFr(v: unknown, avecHeure = false): string {
  if (v === null || v === undefined || v === '') { return ''; }
  if (Array.isArray(v)) {
    const [y, m, d, h, mi] = v as number[];
    const s = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    return avecHeure && h !== undefined ? `${s} ${String(h).padStart(2, '0')}:${String(mi ?? 0).padStart(2, '0')}` : s;
  }
  const str = String(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(str);
  if (!m) { return str; }
  const base = `${m[3]}/${m[2]}/${m[1]}`;
  return avecHeure && m[4] ? `${base} ${m[4]}:${m[5]}` : base;
}

/** Date locale au format ISO yyyy-MM-dd (sans décalage de fuseau). */
export function isoDate(d: Date | string | null | undefined): string | null {
  if (!d) { return null; }
  if (typeof d === 'string') { return d.length >= 10 ? d.slice(0, 10) : d; }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isoDateTime(d: Date | string | null | undefined): string | null {
  if (!d) { return null; }
  if (typeof d === 'string') { return d; }
  return `${isoDate(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:00`;
}
