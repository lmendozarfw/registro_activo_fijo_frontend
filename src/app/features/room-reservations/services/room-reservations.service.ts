import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { isBefore } from 'date-fns';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { unwrapId } from '../../../core/utils/id.utils';
import {
  AvailableSlot,
  AvailableTimeSlotDto,
  CreateReservationRequest,
  MeetingRoom,
  MeetingRoomDto,
  MeetingRoomRequest,
  MeetingRoomSelectorDto,
  Reservation,
  ReservationDto,
  ReservationStatus,
  UpdateReservationRequest,
} from '../models/room-reservations.model';
import { toDate } from '../utils/room-reservations.utils';

@Injectable({ providedIn: 'root' })
export class RoomReservationsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/MeetingRooms`;

  getRooms(search?: string): Observable<MeetingRoom[]> {
    return this.http
      .get<MeetingRoomDto[]>(this.endpoint, { params: this.params({ search }) })
      .pipe(map((rooms) => rooms.map(this.toMeetingRoom)));
  }

  getActiveRooms(search?: string): Observable<MeetingRoom[]> {
    return this.http
      .get<MeetingRoomDto[]>(`${this.endpoint}/active`, { params: this.params({ search }) })
      .pipe(map((rooms) => rooms.map(this.toMeetingRoom)));
  }

  getSelectorRooms(): Observable<MeetingRoomSelectorDto[]> {
    return this.http.get<MeetingRoomSelectorDto[]>(`${this.endpoint}/selector`);
  }

  createRoom(data: MeetingRoomRequest): Observable<string> {
    return this.http
      .post(this.endpoint, data, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  updateRoom(id: string, data: MeetingRoomRequest): Observable<void> {
    return this.http.put<void>(`${this.endpoint}/${id}`, data);
  }

  activateRoom(id: string): Observable<void> {
    return this.http.patch<void>(`${this.endpoint}/${id}/active`, {});
  }

  deactivateRoom(id: string): Observable<void> {
    return this.http.patch<void>(`${this.endpoint}/${id}/inactive`, {});
  }

  getAvailableRooms(startDate: Date, endDate: Date): Observable<MeetingRoom[]> {
    return this.http
      .get<MeetingRoomDto[]>(`${this.endpoint}/available`, {
        params: this.params({ startDate: startDate.toISOString(), endDate: endDate.toISOString() }),
      })
      .pipe(map((rooms) => rooms.map(this.toMeetingRoom)));
  }

  getAvailableTimeSlots(roomId: string, date?: string): Observable<AvailableSlot[]> {
    return this.http
      .get<AvailableTimeSlotDto[]>(`${this.endpoint}/${roomId}/available-time-slots`, {
        params: this.params({ date }),
      })
      .pipe(
        map((slots) =>
          slots.map((slot) => {
            const start = toDate(slot.startDate) ?? new Date();
            const end = toDate(slot.endDate) ?? new Date();
            return { start, end, key: start.toISOString() };
          }),
        ),
      );
  }

  getReservations(startDate: Date, endDate: Date): Observable<Reservation[]> {
    return this.http
      .get<ReservationDto[]>(`${this.endpoint}/reservations`, {
        params: this.params({ startDate: startDate.toISOString(), endDate: endDate.toISOString() }),
      })
      .pipe(map((reservations) => reservations.map(this.toReservation)));
  }

  createReservation(data: CreateReservationRequest): Observable<string> {
    return this.http
      .post(`${this.endpoint}/reservations`, data, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  updateReservation(id: string, data: UpdateReservationRequest): Observable<Reservation> {
    return this.http
      .put<ReservationDto>(`${this.endpoint}/reservations/${id}`, data)
      .pipe(map(this.toReservation));
  }

  cancelReservation(id: string): Observable<void> {
    return this.http.patch<void>(`${this.endpoint}/reservations/${id}/cancel`, {});
  }

  private params(values: Record<string, string | undefined>): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(values)) {
      if (value) params = params.set(key, value);
    }
    return params;
  }

  private toMeetingRoom(dto: MeetingRoomDto): MeetingRoom {
    return {
      ...dto,
      description: dto.description || null,
      createdAt: toDate(dto.createdAt) ?? new Date(),
      updatedAt: toDate(dto.updatedAt),
    };
  }

  private toReservation(dto: ReservationDto): Reservation {
    const startDate = toDate(dto.startDate) ?? new Date();
    const endDate = toDate(dto.endDate) ?? new Date();
    return {
      ...dto,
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
}
