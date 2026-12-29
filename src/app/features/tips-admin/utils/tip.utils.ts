import { TipTypeEnum } from '../enums';
import {
  TipActiveFilter,
  TipLandingFilter,
  TipListDto,
  TipTypeFilter,
} from '../models/tip-admin.model';

export const TIP_TYPE_LABELS: Record<TipTypeEnum, string> = {
  [TipTypeEnum.DID_YOU_KNOW]: '¿Sabías qué?',
  [TipTypeEnum.SECURITY]: 'Seguridad',
  [TipTypeEnum.RECOMMENDATION]: 'Recomendación',
  [TipTypeEnum.TUTORIAL]: 'Tutorial',
};

export const TIP_TYPE_OPTIONS: { label: string; value: TipTypeEnum }[] = [
  { label: TIP_TYPE_LABELS[TipTypeEnum.DID_YOU_KNOW], value: TipTypeEnum.DID_YOU_KNOW },
  { label: TIP_TYPE_LABELS[TipTypeEnum.SECURITY], value: TipTypeEnum.SECURITY },
  { label: TIP_TYPE_LABELS[TipTypeEnum.RECOMMENDATION], value: TipTypeEnum.RECOMMENDATION },
  { label: TIP_TYPE_LABELS[TipTypeEnum.TUTORIAL], value: TipTypeEnum.TUTORIAL },
];

export const TIP_TYPE_FILTER_OPTIONS: { label: string; value: TipTypeFilter }[] = [
  { label: 'Todos los tipos', value: 'All' },
  ...TIP_TYPE_OPTIONS,
];

export const TIP_ACTIVE_FILTER_OPTIONS: { label: string; value: TipActiveFilter }[] = [
  { label: 'Todos los estados', value: 'All' },
  { label: 'Activos', value: 'Active' },
  { label: 'Inactivos', value: 'Inactive' },
];

export const TIP_LANDING_FILTER_OPTIONS: { label: string; value: TipLandingFilter }[] = [
  { label: 'Todos en landing', value: 'All' },
  { label: 'Sí', value: 'true' },
  { label: 'No', value: 'false' },
];

export function tipTypeLabel(type: TipTypeEnum): string {
  return TIP_TYPE_LABELS[type] ?? 'Consejo';
}

export function activeFilterToBoolean(filter: TipActiveFilter): boolean | undefined {
  if (filter === 'Active') return true;
  if (filter === 'Inactive') return false;
  return undefined;
}

export function channelsLabel(tip: Pick<TipListDto, 'showOnLandingPage' | 'sendViaEmail'>): string {
  if (tip.showOnLandingPage && tip.sendViaEmail) return 'Landing + correo';
  if (tip.showOnLandingPage) return 'Solo landing';
  if (tip.sendViaEmail) return 'Solo correo';
  return 'Sin canales';
}
