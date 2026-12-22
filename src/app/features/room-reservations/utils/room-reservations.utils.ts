import {
  addDays,
  addMinutes,
  addMonths,
  addWeeks,
  endOfMonth,
  format,
  getDay,
  isBefore,
  isSameDay,
  setHours,
  setMinutes,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { es } from 'date-fns/locale';
import {
  AvailableSlot,
  MeetingRoom,
  Reservation,
  ReservationStatus,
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
  CANCELLED: 'Cancelada',
};

const BLOCKING_STATUSES: ReservationStatus[] = [ReservationStatus.RESERVED, ReservationStatus.IN_PROGRESS];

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

export function isBlocking(status: ReservationStatus): boolean {
  return BLOCKING_STATUSES.includes(status);
}

export function reservationsOverlap(
  start: Date,
  end: Date,
  reservations: Reservation[],
  roomId: string,
  ignoreReservationId?: string,
): boolean {
  return reservations.some(
    (reservation) =>
      reservation.id !== ignoreReservationId &&
      reservation.meetingRoomId === roomId &&
      isBlocking(reservation.status) &&
      isBefore(start, reservation.endDate) &&
      isBefore(reservation.startDate, end),
  );
}

export function isRoomAvailable(
  room: MeetingRoom,
  start: Date,
  end: Date,
  reservations: Reservation[],
  ignoreReservationId?: string,
): boolean {
  if (!room.isActive || !room.allowsReservations) return false;
  if (!isBefore(start, end)) return false;
  return !reservationsOverlap(start, end, reservations, room.id, ignoreReservationId);
}

export function getAvailableRooms(
  rooms: MeetingRoom[],
  start: Date,
  end: Date,
  reservations: Reservation[],
): MeetingRoom[] {
  return rooms.filter((room) => isRoomAvailable(room, start, end, reservations));
}

export function getNextAvailableSlots(
  room: MeetingRoom,
  reservations: Reservation[],
  limit = 8,
): AvailableSlot[] {
  const today = startOfDay(new Date());
  let currentDay = startOfWeek(today, { weekStartsOn: 1 });
  const slots: AvailableSlot[] = [];
  const hours = [9, 10, 11, 13, 14, 16];
  let guard = 0;

  while (slots.length < limit && guard < 90) {
    if (!isBefore(currentDay, today) && getDay(currentDay) !== 0) {
      for (const hour of hours) {
        const start = setMinutes(setHours(currentDay, hour), 0);
        const end = addMinutes(start, 60);
        if (isRoomAvailable(room, start, end, reservations)) {
          slots.push({ start, end, key: start.toISOString() });
          if (slots.length === limit) break;
        }
      }
    }
    currentDay = addDays(currentDay, 1);
    guard += 1;
  }

  return slots;
}

export function getMonthDays(viewDate: Date): Date[] {
  const start = startOfMonth(viewDate);
  const end = endOfMonth(viewDate);
  const days: Date[] = [];
  let current = start;
  while (!isBefore(end, current)) {
    if (getDay(current) !== 0) days.push(current);
    current = addDays(current, 1);
  }
  return days;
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

export function isSameDate(value: Date | null, comparison: Date): boolean {
  return !!value && isSameDay(value, comparison);
}

export function createDemoRooms(): MeetingRoom[] {
  const base = startOfDay(new Date());
  const definitions: Array<Pick<MeetingRoom, 'name' | 'description' | 'location' | 'capacity' | 'color'>> = [
    {
      name: 'Sala Ámbar',
      description: 'Ideal para reuniones de equipo y sesiones de trabajo.',
      location: 'Planta 2 · Ala norte',
      capacity: 12,
      color: '#f59e0b',
    },
    {
      name: 'Sala Océano',
      description: 'Espacio amplio para presentaciones y talleres.',
      location: 'Planta 1 · Recepción',
      capacity: 24,
      color: '#0ea5e9',
    },
    {
      name: 'Sala Violeta',
      description: 'Sala pequeña para entrevistas y llamadas.',
      location: 'Planta 3 · Centro',
      capacity: 6,
      color: '#8b5cf6',
    },
    {
      name: 'Sala Esmeralda',
      description: 'Equipada con pantalla y conferencia remota.',
      location: 'Planta 2 · Ala sur',
      capacity: 16,
      color: '#10b981',
    },
  ];

  return definitions.map((definition, index) => ({
    id: `demo-room-${index + 1}`,
    ...definition,
    isActive: true,
    allowsReservations: true,
    createdAt: base,
    updatedAt: null,
  }));
}

export function createDemoReservations(rooms: MeetingRoom[]): Reservation[] {
  if (!rooms.length) return [];

  const today = startOfDay(new Date());
  const base = startOfWeek(today, { weekStartsOn: 1 });
  const titles = [
    'Reunión de equipo',
    'Revisión de proyectos',
    'Entrevista de candidato',
    'Sesión de planeación',
    'Presentación de resultados',
    'Taller de procesos',
  ];
  const result: Reservation[] = [];

  for (let offset = -14; offset <= 21; offset += 1) {
    const day = addDays(base, offset);
    if (getDay(day) === 0) continue;

    const count = offset % 4 === 0 ? 2 : offset % 3 === 0 ? 1 : 0;

    for (let index = 0; index < count; index += 1) {
      const room = rooms[(offset + index * 2 + 40) % rooms.length];
      const hour = 9 + ((offset + index * 3 + 21) % 8);
      const start = setMinutes(setHours(day, hour), index % 2 === 0 ? 0 : 30);
      const end = addMinutes(start, 60);
      const status: ReservationStatus = isBefore(day, today)
        ? ReservationStatus.COMPLETED
        : offset % 13 === 0
          ? ReservationStatus.CANCELLED
          : ReservationStatus.RESERVED;

      result.push({
        id: `demo-reservation-${offset}-${index}`,
        meetingRoomId: room.id,
        title: titles[(offset + index + 30) % titles.length],
        description: 'Reservación de ejemplo para mostrar la agenda corporativa.',
        startDate: start,
        endDate: end,
        reservedByUserId: 'demo-user',
        attendeesCount: Math.min(room.capacity, 4 + ((offset + index) % 6)),
        status,
        color: room.color,
        createdAt: start,
        updatedAt: null,
      });
    }
  }

  return result;
}
