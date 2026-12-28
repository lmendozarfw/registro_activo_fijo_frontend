import { InjectionToken, Provider } from '@angular/core';

/**
 * Categorías conocidas. Cualquier otro valor se acepta y usa el acento por defecto,
 * así el módulo de administración puede crear categorías nuevas sin tocar el código.
 */
export type StiKnownCategory = 'sabias' | 'seguridad' | 'recomendacion' | 'tutorial';

export interface StiPost {
  id: string;
  category: StiKnownCategory | (string & {});
  categoryLabel: string;
  /** Nombre de "archivo" que se muestra en la barra de la terminal, p. ej. `atajos-windows.md`. */
  slug: string;
  title: string;
  excerpt: string;
  /** Fecha ISO 8601. */
  publishedAt: string;
  readingMinutes: number;
  /** HTML enriquecido generado por el editor del módulo interno. */
  html: string;
}

export interface StiRating {
  value: number;
  comment: string;
}

export interface StiLevel {
  value: number;
  label: string;
}

export const STI_LEVELS: readonly StiLevel[] = [
  { value: 1, label: 'Nada útil' },
  { value: 2, label: 'Poco útil' },
  { value: 3, label: 'Útil' },
  { value: 4, label: 'Muy útil' },
  { value: 5, label: 'Imprescindible' },
];

export interface StiConfig {
  /** GET que devuelve `StiPost[]`. */
  postsUrl?: string;
  /** POST que recibe `{ postId, value, comment }`. */
  feedbackUrl?: string;
  /** Milisegundos que el toast permanece visible. Por defecto 14000. */
  toastDuration?: number;
}

export const STI_CONFIG = new InjectionToken<StiConfig>('STI_CONFIG');

export function provideSistemasTeInforma(config: StiConfig = {}): Provider {
  return { provide: STI_CONFIG, useValue: config };
}

export function stiMeter(value: number): string {
  return '█'.repeat(value) + '░'.repeat(STI_LEVELS.length - value);
}

const relativeFormatter = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
const dateFormatter = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });

export function stiRelativeTime(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return relativeFormatter.format(Math.round(seconds / size), unit);
  }
  return 'ahora';
}

export function stiFormatDate(iso: string): string {
  return dateFormatter.format(new Date(iso)).replace('.', '');
}
