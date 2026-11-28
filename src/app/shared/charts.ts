import { ChartConfiguration, ChartData, ChartOptions } from 'chart.js';
import { abreger, formatMontant } from './pipes/montant.pipe';

export const PALETTE = ['#2563eb', '#7c3aed', '#059669', '#d97706', '#dc2626', '#0891b2', '#db2777', '#65a30d', '#475569', '#ea580c'];

function couleurTexte(): string {
  return document.documentElement.classList.contains('dark-theme') ? '#94a3b8' : '#64748b';
}

function grille(): string {
  return document.documentElement.classList.contains('dark-theme') ? 'rgba(148,163,184,.12)' : 'rgba(100,116,139,.12)';
}

export function optionsAxes(horizontal = false, empile = false): ChartOptions<'bar' | 'line'> {
  const ticks = { color: couleurTexte(), font: { family: 'Inter', size: 11 } };
  const valeur = { ...ticks, callback: (v: string | number) => abreger(v) };
  return {
    responsive: true, maintainAspectRatio: false, indexAxis: horizontal ? 'y' : 'x',
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'bottom', labels: { color: couleurTexte(), usePointStyle: true, boxWidth: 8, font: { family: 'Inter', size: 12 } } },
      tooltip: { callbacks: { label: c => ` ${c.dataset.label ?? ''} : ${formatMontant(horizontal ? c.parsed.x : c.parsed.y)}` } }
    },
    scales: {
      x: { stacked: empile, grid: { display: horizontal, color: grille() }, ticks: horizontal ? valeur : ticks, border: { display: false } },
      y: { stacked: empile, grid: { display: !horizontal, color: grille() }, ticks: horizontal ? ticks : valeur, border: { display: false } }
    }
  } as ChartOptions<'bar' | 'line'>;
}

export function optionsDonut(): ChartOptions<'doughnut'> {
  return {
    responsive: true, maintainAspectRatio: false, cutout: '68%',
    plugins: {
      legend: { position: 'bottom', labels: { color: couleurTexte(), usePointStyle: true, boxWidth: 8, padding: 10, font: { family: 'Inter', size: 11 } } },
      tooltip: { callbacks: { label: c => ` ${c.label} : ${formatMontant(c.parsed)}` } }
    }
  };
}

export function barres(labels: string[], series: { label: string; data: number[]; couleur?: string }[]): ChartData<'bar'> {
  return {
    labels,
    datasets: series.map((s, i) => ({ label: s.label, data: s.data, backgroundColor: s.couleur ?? PALETTE[i % PALETTE.length], borderRadius: 6, maxBarThickness: 34 }))
  };
}

export function lignes(labels: string[], series: { label: string; data: number[]; couleur?: string; remplir?: boolean }[]): ChartData<'line'> {
  return {
    labels,
    datasets: series.map((s, i) => {
      const c = s.couleur ?? PALETTE[i % PALETTE.length];
      return { label: s.label, data: s.data, borderColor: c, backgroundColor: c + '22', fill: s.remplir ?? true, tension: .35, pointRadius: 3, pointHoverRadius: 6, borderWidth: 2.5 };
    })
  };
}

export function donut(labels: string[], data: number[]): ChartData<'doughnut'> {
  return { labels, datasets: [{ data, backgroundColor: labels.map((_, i) => PALETTE[i % PALETTE.length]), borderWidth: 0, hoverOffset: 8 }] };
}

export function nombre(v: unknown): number {
  const n = Number(v ?? 0);
  return isNaN(n) ? 0 : n;
}

export function moisLibelle(m: string): string {
  const [y, mo] = String(m).split('-');
  const noms = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return mo ? `${noms[Number(mo) - 1]} ${y.slice(2)}` : m;
}

export type Config<T extends 'bar' | 'line' | 'doughnut'> = ChartConfiguration<T>;
