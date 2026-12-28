import {
  addDays,
  addMonths,
  addWeeks,
  format,
  getDay,
  isBefore,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';
import {
  MeetingRoom,
  MultimediaKiosk,
  MultimediaKioskDto,
  Reservation,
  ReservationDto,
  ReservationStatus,
  ResourceKind,
  RoomColor,
} from '../models/room-reservations.model';

export const ROOM_COLORS: RoomColor[] = [
  { primary: '#e11d48', soft: '#fff1f2', text: '#9f1239', border: '#fb7185' },
  { primary: '#0ea5e9', soft: '#f0f9ff', text: '#0369a1', border: '#38bdf8' },
  { primary: '#7c3aed', soft: '#f5f3ff', text: '#5b21b6', border: '#a78bfa' },
  { primary: '#059669', soft: '#ecfdf5', text: '#047857', border: '#34d399' },
  { primary: '#d97706', soft: '#fffbeb', text: '#b45309', border: '#fbbf24' },
  { primary: '#db2777', soft: '#fdf2f8', text: '#9d174d', border: '#f472b6' },
];

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  RESERVED: 'Reservada',
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada'
};

export const STATUS_DOT_COLORS: Record<ReservationStatus, string> = {
  RESERVED: '#f33a20',
  IN_PROGRESS: '#059669',
  COMPLETED: '#2563eb',
  CANCELLED: '#9ca3af',
};

export function colorForIndex(index: number): RoomColor {
  return ROOM_COLORS[Math.abs(index) % ROOM_COLORS.length];
}

export function roomColorFromHex(hex: string, fallbackIndex = 0): RoomColor {
  const normalized = hex?.trim().toLowerCase();
  if (!normalized || !/^#([0-9a-f]{6})$/.test(normalized)) return colorForIndex(fallbackIndex);
  const value = normalized.slice(1);
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const mix = (channel: number) => Math.round(channel + (255 - channel) * 0.86);
  const dark = (channel: number) => Math.max(0, Math.round(channel * 0.62));
  return {
    primary: normalized,
    soft: `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`,
    text: `rgb(${dark(r)}, ${dark(g)}, ${dark(b)})`,
    border: normalized,
  };
}

export function colorForRoom(rooms: MeetingRoom[], roomId: string): RoomColor {
  const index = rooms.findIndex((room) => room.id === roomId);
  const room = index >= 0 ? rooms[index] : null;
  if (room?.color) return roomColorFromHex(room.color, index);
  return colorForIndex(index < 0 ? 0 : index);
}

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function combineDateTime(date: string, time: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1, hour ?? 0, minute ?? 0);
}

export function formatTime(value: Date): string {
  return format(value, 'HH:mm');
}

export function formatRange(start: Date, end: Date): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

export function formatSlotDate(value: Date): string {
  return format(value, 'EEE d MMM', { locale: es });
}

export function reservationsOverlap(
  start: Date,
  end: Date,
  reservations: Reservation[],
  resourceId: string,
  excludeReservationId?: string,
  resourceKind?: ResourceKind,
): boolean {
  if (!resourceId || !isBefore(start, end)) return false;

  return reservations.some((reservation) => {
    if (reservation.id === excludeReservationId) return false;
    if (reservation.status === ReservationStatus.CANCELLED) return false;

    const sameResource = resourceKind === 'kiosk'
      ? reservation.multimediaKioskId === resourceId
      : resourceKind === 'room'
        ? reservation.meetingRoomId === resourceId
        : reservation.meetingRoomId === resourceId || reservation.multimediaKioskId === resourceId;

    return sameResource && isBefore(start, reservation.endDate) && isBefore(reservation.startDate, end);
  });
}

export function isKioskReservation(reservation: Pick<ReservationDto, 'multimediaKioskId' | 'meetingRoomId'>): boolean {
  return reservation.multimediaKioskId != null || reservation.meetingRoomId == null;
}

export function toMultimediaKiosk(dto: MultimediaKioskDto): MultimediaKiosk {
  return {
    ...dto,
    description: dto.description || null,
    createdAt: toDate(dto.createdAt) ?? new Date(),
    updatedAt: toDate(dto.updatedAt),
  };
}

export function toReservation(dto: ReservationDto): Reservation {
  const startDate = toDate(dto.startDate) ?? new Date();
  const endDate = toDate(dto.endDate) ?? new Date();
  return {
    ...dto,
    meetingRoomId: dto.meetingRoomId ?? null,
    meetingRoomName: dto.meetingRoomName ?? null,
    meetingRoomColor: dto.meetingRoomColor ?? null,
    multimediaKioskId: dto.multimediaKioskId ?? null,
    multimediaKioskName: dto.multimediaKioskName ?? null,
    multimediaKioskColor: dto.multimediaKioskColor ?? null,
    description: dto.description || null,
    startDate,
    endDate,
    createdAt: toDate(dto.createdAt) ?? new Date(),
    updatedAt: toDate(dto.updatedAt),
    status: dto.status,
    assistants: (dto.assistants ?? []).map((assistant) => ({
      idReservation: assistant.idReservation,
      idEmployee: assistant.idEmployee,
      isRequired: assistant.isRequired,
      employeeFullName: assistant.employeeFullName,
    })),
  };
}

export function nextBusinessDate(value: Date): Date {
  let result = startOfDay(value);
  if (getDay(result) === 0) result = addDays(result, 1);
  return result;
}

export function normalizeViewDate(value: Date, view: 'month' | 'week' | 'day'): Date {
  if (view === 'month') return startOfMonth(value);
  if (view === 'week') return startOfWeek(value, { weekStartsOn: 1 });
  return nextBusinessDate(startOfDay(value));
}

export function moveViewDate(value: Date, view: 'month' | 'week' | 'day', direction: -1 | 1): Date {
  if (view === 'month') return addMonths(startOfMonth(value), direction);
  if (view === 'week') return addWeeks(startOfWeek(value, { weekStartsOn: 1 }), direction);
  return nextBusinessDate(addDays(startOfDay(value), direction));
}


