import { describe, expect, it } from 'vitest';
import { Reservation, ReservationDto, ReservationStatus } from '../models/room-reservations.model';
import {
  STATUS_LABELS,
  isKioskReservation,
  reservationsOverlap,
  toReservation,
} from './room-reservations.utils';

function makeReservation(overrides: Partial<Reservation> = {}): Reservation {
  return {
    id: 'res-1',
    meetingRoomId: 'room-1',
    meetingRoomName: 'Sala A',
    meetingRoomColor: '#e11d48',
    multimediaKioskId: null,
    multimediaKioskName: null,
    multimediaKioskColor: null,
    title: 'Reunión',
    description: null,
    startDate: new Date('2026-12-28T15:00:00.000Z'),
    endDate: new Date('2026-12-28T16:00:00.000Z'),
    reservedByUserId: 'user-1',
    reservedByUsername: 'jperez',
    attendeesCount: 2,
    createdAt: new Date('2026-12-28T12:00:00.000Z'),
    updatedAt: null,
    status: ReservationStatus.RESERVED,
    assistants: [],
    ...overrides,
  };
}

describe('room-reservations utils', () => {
  it('incluye etiquetas para todos los estatus serializados como string', () => {
    expect(STATUS_LABELS[ReservationStatus.RESERVED]).toBe('Reservada');
    expect(STATUS_LABELS[ReservationStatus.IN_PROGRESS]).toBe('En curso');
    expect(STATUS_LABELS[ReservationStatus.COMPLETED]).toBe('Completada');
    expect(STATUS_LABELS[ReservationStatus.CANCELLED]).toBe('Cancelada');
  });

  it('mapea ReservationDto de kiosco con meetingRoomId null y assistants nulo/omitido', () => {
    const dto: ReservationDto = {
      id: 'k-res-1',
      meetingRoomId: null,
      meetingRoomName: null,
      multimediaKioskId: 'kiosk-1',
      multimediaKioskName: 'Kiosco Lobby',
      multimediaKioskColor: '#7c3aed',
      title: 'Presentación',
      description: null,
      startDate: '2026-12-28T15:00:00Z',
      endDate: '2026-12-28T16:00:00Z',
      reservedByUserId: 'user-1',
      reservedByUsername: 'jperez',
      attendeesCount: 4,
      createdAt: '2026-12-28T12:00:00Z',
      updatedAt: null,
      status: ReservationStatus.IN_PROGRESS,
      assistants: null,
    };

    const mapped = toReservation(dto);
    expect(mapped.meetingRoomId).toBeNull();
    expect(mapped.multimediaKioskId).toBe('kiosk-1');
    expect(mapped.multimediaKioskName).toBe('Kiosco Lobby');
    expect(mapped.assistants).toEqual([]);
    expect(mapped.status).toBe(ReservationStatus.IN_PROGRESS);
    expect(isKioskReservation(mapped)).toBe(true);
    expect(mapped.startDate).toBeInstanceOf(Date);
  });

  it('ignora reservaciones CANCELLED al calcular solapamiento', () => {
    const cancelled = makeReservation({ status: ReservationStatus.CANCELLED });
    const start = new Date('2026-12-28T15:30:00.000Z');
    const end = new Date('2026-12-28T16:30:00.000Z');

    expect(reservationsOverlap(start, end, [cancelled], 'room-1', undefined, 'room')).toBe(false);
  });

  it('detecta solapamiento en la misma sala y excluye el id indicado', () => {
    const existing = makeReservation();
    const start = new Date('2026-12-28T15:30:00.000Z');
    const end = new Date('2026-12-28T16:30:00.000Z');

    expect(reservationsOverlap(start, end, [existing], 'room-1', undefined, 'room')).toBe(true);
    expect(reservationsOverlap(start, end, [existing], 'room-1', 'res-1', 'room')).toBe(false);
  });

  it('no mezcla disponibilidad entre salas y kioscos aunque compartan horario', () => {
    const roomReservation = makeReservation();
    const kioskReservation = makeReservation({
      id: 'k-res-1',
      meetingRoomId: null,
      multimediaKioskId: 'kiosk-1',
    });
    const start = new Date('2026-12-28T15:30:00.000Z');
    const end = new Date('2026-12-28T16:30:00.000Z');

    expect(
      reservationsOverlap(start, end, [roomReservation], 'kiosk-1', undefined, 'kiosk'),
    ).toBe(false);
    expect(
      reservationsOverlap(start, end, [kioskReservation], 'room-1', undefined, 'room'),
    ).toBe(false);
    expect(
      reservationsOverlap(start, end, [kioskReservation], 'kiosk-1', undefined, 'kiosk'),
    ).toBe(true);
    expect(
      reservationsOverlap(start, end, [roomReservation], 'room-1', undefined, 'room'),
    ).toBe(true);
  });

  it('no considera solapamiento cuando un rango inicia exactamente al terminar otro', () => {
    const existing = makeReservation();
    const start = new Date('2026-12-28T16:00:00.000Z');
    const end = new Date('2026-12-28T17:00:00.000Z');

    expect(reservationsOverlap(start, end, [existing], 'room-1', undefined, 'room')).toBe(false);
  });
});
