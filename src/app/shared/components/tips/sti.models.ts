import { TipTypeEnum } from '../../../features/tips-admin/enums';
import { tipTypeLabel } from '../../../features/tips-admin/utils/tip.utils';

export interface StiTipRating {
  id?: string;
  tipId: string;
  anonymousUserId: string;
  rating: number;
  message?: string | null;
  gradingDate: string;
  updatedAt: string;
}

export interface StiTip {
  id?: string;
  type: TipTypeEnum | (string & {});
  title: string;
  resume: string;
  message: string;
  publicationDate: string;
  isPublished?: boolean;
  active: boolean;
  showOnLandingPage: boolean;
  sendViaEmail: boolean;
  ratings: StiTipRating[];
  averageRating?: number;
  ratingsCount?: number;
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

const CATEGORY_BY_TYPE: Record<string, string> = {
  [TipTypeEnum.DID_YOU_KNOW]: 'sabias',
  [TipTypeEnum.SECURITY]: 'seguridad',
  [TipTypeEnum.RECOMMENDATION]: 'recomendacion',
  [TipTypeEnum.TUTORIAL]: 'tutorial',
};

export function stiTypeLabel(type: StiTip['type']): string {
  return tipTypeLabel(type as TipTypeEnum);
}

export function stiCategory(type: StiTip['type']): string {
  return CATEGORY_BY_TYPE[type] ?? '';
}

export function stiCommand(tip: StiTip): string {
  const suffix = tip.id ? `-${tip.id.slice(0, 8)}` : '';
  return `cat consejo${suffix}.md`;
}

export function stiRatingSummary(ratings: readonly StiTipRating[] = []): {
  average: number;
  count: number;
} {
  const count = ratings.length;
  return {
    average: count
      ? ratings.reduce((sum, item) => sum + Number(item.rating), 0) / count
      : 0,
    count,
  };
}

export function stiLevelLabel(value: number): string {
  const index = Math.max(1, Math.min(STI_LEVELS.length, Math.round(value))) - 1;
  return STI_LEVELS[index].label;
}

export function stiMeter(value: number): string {
  const filled = Math.max(0, Math.min(STI_LEVELS.length, Math.round(value)));
  return '█'.repeat(filled) + '░'.repeat(STI_LEVELS.length - filled);
}

const relativeFormatter = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
const dateFormatter = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });

export function stiRelativeTime(iso: string, now = Date.now()): string {
  const date = new Date(iso).getTime();
  if (Number.isNaN(date)) return '';
  const seconds = Math.round((date - now) / 1000);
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
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return dateFormatter.format(date).replace('.', '');
}
