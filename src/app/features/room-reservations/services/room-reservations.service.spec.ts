import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { ReservationDto, ReservationStatus } from '../models/room-reservations.model';
import { RoomReservationsService } from './room-reservations.service';

describe('RoomReservationsService', () => {
  let service: RoomReservationsService;
  let httpMock: HttpTestingController;
  const endpoint = `${environment.apiUrl}/MeetingRooms`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RoomReservationsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('getReservations filtra reservaciones de kioscos que devuelve MeetingRooms/reservations', () => {
    const base: ReservationDto = {
      id: 'room-res',
      meetingRoomId: 'room-1',
      meetingRoomName: 'Sala A',
      multimediaKioskId: null,
      multimediaKioskName: null,
      title: 'Junta',
      description: null,
      startDate: '2026-12-28T15:00:00Z',
      endDate: '2026-12-28T16:00:00Z',
      reservedByUserId: 'user-1',
      reservedByUsername: 'jperez',
      attendeesCount: 2,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: null,
      status: ReservationStatus.RESERVED,
      assistants: [],
    };

    let resultIds: string[] = [];
    service
      .getReservations(new Date('2026-12-01T00:00:00Z'), new Date('2026-12-31T00:00:00Z'))
      .subscribe((items) => (resultIds = items.map((item) => item.id)));

    const req = httpMock.expectOne((r) => r.url === `${endpoint}/reservations`);
    req.flush([
      base,
      { ...base, id: 'kiosk-res', meetingRoomId: null, meetingRoomName: null, multimediaKioskId: 'kiosk-1' },
    ]);

    expect(resultIds).toEqual(['room-res']);
  });

  it('createReservation acepta assistants omitido y envía attendeesCount', () => {
    let createdId = '';
    service
      .createReservation({
        meetingRoomId: 'room-1',
        title: 'Junta',
        startDate: '2026-12-28T15:00:00.000Z',
        endDate: '2026-12-28T16:00:00.000Z',
        reservedByUserId: 'user-1',
        attendeesCount: 4,
      })
      .subscribe((id) => (createdId = id));

    const req = httpMock.expectOne(`${endpoint}/reservations`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.attendeesCount).toBe(4);
    expect('assistants' in req.request.body).toBe(false);
    req.flush('"room-res-id"');

    expect(createdId).toBe('room-res-id');
  });
});
