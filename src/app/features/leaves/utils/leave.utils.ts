import { LeaveKind, LeaveStatus } from '../models/leave.model';

const KIND_LABELS: Record<LeaveKind, string> = {
  EarlyDeparture: 'Salida anticipada',
  HourlyExit: 'Salida por hora',
  LateArrival: 'Entrada tarde',
  Vacation: 'Vacaciones',
  Errand: 'Trámite o urgencia',
};

const STATUS_LABELS: Record<LeaveStatus, string> = {
  PendingSupervisor: 'Pendiente de supervisor',
  PendingManager: 'Pendiente de gerente',
  PendingDirector: 'Pendiente de dirección',
  PendingHumanResources: 'Pendiente de RH',
  Approved: 'Aprobada',
  Denied: 'Denegada',
};

export function leaveKindLabel(kind: string): string {
  return KIND_LABELS[kind as LeaveKind] ?? kind;
}

export function leaveStatusLabel(status: string): string {
  return STATUS_LABELS[status as LeaveStatus] ?? status;
}

export function leaveStatusSeverity(status: string): 'success' | 'danger' | 'warn' | 'info' | 'secondary' {
  if (status === 'Approved') return 'success';
  if (status === 'Denied') return 'danger';
  if (status === 'PendingHumanResources') return 'info';
  return 'warn';
}

export function toDateOnly(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toTime(value: Date): string {
  const hours = String(value.getHours()).padStart(2, '0');
  const minutes = String(value.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}:00`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const [date] = value.split('T');
  const [year, month, day] = date.split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  return value.slice(0, 5);
}
