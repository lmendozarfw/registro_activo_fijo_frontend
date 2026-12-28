import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import {
  MultimediaKioskDto,
  MultimediaKioskRequest,
  ReservationDto,
  ReservationStatus,
} from '../models/room-reservations.model';
import { MultimediaKiosksService } from './multimedia-kiosks.service';

const baseUrl = `${environment.apiUrl}/MultimediaKiosks`;
const reservationsUrl = `${environment.apiUrl}/MultimediaKiosk/reservations`;

function kioskDto(overrides: Partial<MultimediaKioskDto> = {}): MultimediaKioskDto {
  return {
    id: 'kiosk-1',
    name: 'Kiosco Lobby',
    description: 'Pantalla interactiva',
    color: '#7c3aed',
    allowsReservations: true,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: null,
    active: true,
    ...overrides,
  };
}

function reservationDto(overrides: Partial<ReservationDto> = {}): ReservationDto {
  return {
    id: 'res-k-1',
    meetingRoomId: null,
    meetingRoomName: null,
    multimediaKioskId: 'kiosk-1',
    multimediaKioskName: 'Kiosco Lobby',
    multimediaKioskColor: '#7c3aed',
    title: 'Demo',
    description: null,
    startDate: '2026-12-28T15:00:00Z',
    endDate: '2026-12-28T16:00:00Z',
    reservedByUserId: 'user-1',
    reservedByUsername: 'jperez',
    attendeesCount: 3,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: null,
    status: ReservationStatus.RESERVED,
    assistants: [],
    ...overrides,
  };
}

describe('MultimediaKiosksService', () => {
  let service: MultimediaKiosksService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MultimediaKiosksService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('consulta kioscos con parámetro search y mapea fechas', () => {
    let result: unknown;
    service.getKiosks('lobby').subscribe((items) => (result = items));

    const req = httpMock.expectOne((r) => r.url === baseUrl && r.params.get('search') === 'lobby');
    expect(req.request.method).toBe('GET');
    req.flush([kioskDto()]);

    const items = result as ReturnType<typeof kioskDto>[];
    expect(items).toHaveLength(1);
    expect((items[0] as unknown as { createdAt: Date }).createdAt).toBeInstanceOf(Date);
  });

  it('crea kiosco enviando únicamente campos soportados (sin location ni capacity)', () => {
    let id = '';
    const payload: MultimediaKioskRequest & { location?: string; capacity?: number } = {
      name: 'Kiosco Nuevo',
      description: null,
      active: false,
      allowsReservations: false,
      color: '#123456',
      location: 'No debe enviarse',
      capacity: 99,
    };

    service.createKiosk(payload).subscribe((value) => (id = value));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Kiosco Nuevo',
      description: null,
      active: false,
      allowsReservations: false,
      color: '#123456',
    });
    req.flush('"4b2a6d3e-1111-4222-8333-444455556666"');

    expect(id).toBe('4b2a6d3e-1111-4222-8333-444455556666');
  });

  it('actualiza kiosco con PUT sin location ni capacity', () => {
    let completed = false;
    const payload: MultimediaKioskRequest = {
      name: 'Kiosco Editado',
      description: 'Nueva descripción',
      active: true,
      allowsReservations: true,
      color: '#ff0000',
    };

    service.updateKiosk('kiosk-1', payload).subscribe(() => (completed = true));

    const req = httpMock.expectOne(`${baseUrl}/kiosk-1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(completed).toBe(true);
  });

  it('activa y desactiva kioscos por PATCH', () => {
    service.deactivateKiosk('kiosk-1').subscribe();
    const deactivateReq = httpMock.expectOne(`${baseUrl}/kiosk-1/inactive`);
    expect(deactivateReq.request.method).toBe('PATCH');
    deactivateReq.flush(null);

    service.activateKiosk('kiosk-1').subscribe();
    const activateReq = httpMock.expectOne(`${baseUrl}/kiosk-1/active`);
    expect(activateReq.request.method).toBe('PATCH');
    activateReq.flush(null);
  });

  it('consulta kioscos disponibles con startDate y endDate ISO', () => {
    const start = new Date('2026-12-29T15:00:00.000Z');
    const end = new Date('2026-12-29T16:00:00.000Z');
    service.getAvailableKiosks(start, end).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${baseUrl}/available`);
    expect(req.request.params.get('startDate')).toBe(start.toISOString());
    expect(req.request.params.get('endDate')).toBe(end.toISOString());
    req.flush([kioskDto()]);
  });

  it('consulta available-time-slots con date YYYY-MM-DD', () => {
    let slots: { key: string }[] = [];
    service.getAvailableTimeSlots('kiosk-1', '2026-12-29').subscribe((items) => (slots = items));

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${baseUrl}/kiosk-1/available-time-slots` && r.params.get('date') === '2026-12-29',
    );
    req.flush([{ startDate: '2026-12-29T14:00:00Z', endDate: '2026-12-29T15:00:00Z' }]);

    expect(slots).toHaveLength(1);
    expect(slots[0].key).toBe('2026-12-29T14:00:00.000Z');
  });

  it('obtiene reservaciones de kioscos filtrando cualquier registro sin multimediaKioskId', () => {
    let resultIds: string[] = [];
    const start = new Date('2026-12-01T00:00:00.000Z');
    const end = new Date('2026-12-31T23:59:59.000Z');

    service.getReservations(start, end).subscribe((items) => (resultIds = items.map((i) => i.id)));

    const req = httpMock.expectOne((r) => r.url === reservationsUrl);
    expect(req.request.params.get('startDate')).toBe(start.toISOString());
    req.flush([
      reservationDto({ id: 'kiosco-res' }),
      reservationDto({ id: 'room-res', multimediaKioskId: null, meetingRoomId: 'room-1' }),
    ]);

    expect(resultIds).toEqual(['kiosco-res']);
  });

  it('crea reservación de kiosco omitiendo assistants cuando está vacío', () => {
    service
      .createReservation({
        multimediaKioskId: 'kiosk-1',
        title: 'Sesión',
        description: null,
        startDate: '2026-12-29T15:00:00.000Z',
        endDate: '2026-12-29T16:00:00.000Z',
        reservedByUserId: 'user-1',
        attendeesCount: 2,
        assistants: [],
      })
      .subscribe();

    const req = httpMock.expectOne(reservationsUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.attendeesCount).toBe(2);
    expect('assistants' in req.request.body).toBe(false);
    expect(req.request.body.multimediaKioskId).toBe('kiosk-1');
    req.flush('4b2a6d3e-1111-4222-8333-444455556666');
  });

  it('crea reservación de kiosco incluyendo assistants cuando se proporcionan', () => {
    service
      .createReservation({
        multimediaKioskId: 'kiosk-1',
        title: 'Sesión',
        startDate: '2026-12-29T15:00:00.000Z',
        endDate: '2026-12-29T16:00:00.000Z',
        reservedByUserId: 'user-1',
        attendeesCount: 2,
        assistants: [{ idEmployee: 'emp-1', isRequired: true }],
      })
      .subscribe();

    const req = httpMock.expectOne(reservationsUrl);
    expect(req.request.body.assistants).toEqual([{ idEmployee: 'emp-1', isRequired: true }]);
    req.flush('4b2a6d3e-1111-4222-8333-444455556666');
  });

  it('actualiza reservación de kiosco sin cambiar el kiosko ni enviar assistants', () => {
    service
      .updateReservation('res-k-1', {
        title: 'Título editado',
        description: 'Notas',
        startDate: '2026-12-29T16:00:00.000Z',
        endDate: '2026-12-29T17:00:00.000Z',
        attendeesCount: 5,
      })
      .subscribe();

    const req = httpMock.expectOne(`${reservationsUrl}/res-k-1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      title: 'Título editado',
      description: 'Notas',
      startDate: '2026-12-29T16:00:00.000Z',
      endDate: '2026-12-29T17:00:00.000Z',
      attendeesCount: 5,
    });
    req.flush(reservationDto({ title: 'Título editado', attendeesCount: 5 }));
  });

  it('cancela reservación de kiosco con PATCH /cancel', () => {
    service.cancelReservation('res-k-1').subscribe();
    const req = httpMock.expectOne(`${reservationsUrl}/res-k-1/cancel`);
    expect(req.request.method).toBe('PATCH');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
