import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreateReservationRequest,
  MeetingRoom,
  Reservation,
  ReservationStatus,
} from '../models/room-reservations.model';
import { toDate } from '../utils/room-reservations.utils';

type RawEntity = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class RoomReservationsService {
  private readonly http = inject(HttpClient);
  private readonly roomsEndpoint = 'MeetingRooms';
  private readonly reservationsEndpoint = 'Reservations';

  getRooms(): Observable<MeetingRoom[]> {
    return this.http
      .get<unknown[]>(`${environment.apiUrl}/${this.roomsEndpoint}`)
      .pipe(
        map((response) =>
          Array.isArray(response) ? response.map((item) => this.mapRoom(item)) : [],
        ),
      );
  }

  getReservations(): Observable<Reservation[]> {
    return this.http
      .get<unknown[]>(`${environment.apiUrl}/${this.reservationsEndpoint}`)
      .pipe(
        map((response) =>
          Array.isArray(response) ? response.map((item) => this.mapReservation(item)) : [],
        ),
      );
  }

  createReservation(request: CreateReservationRequest): Observable<Reservation> {
    return this.http
      .post<unknown>(`${environment.apiUrl}/${this.reservationsEndpoint}`, request)
      .pipe(
        map((response) =>
          response && typeof response === 'object'
            ? this.mapReservation(response as RawEntity, request)
            : this.mapReservation({ ...request, id: crypto.randomUUID() }, request),
        ),
      );
  }

  private mapRoom(raw: unknown): MeetingRoom {
    const item = (raw ?? {}) as RawEntity;
    const createdAt = toDate(this.pick(item, 'createdAt', 'created_at')) ?? new Date();

    return {
      id: this.pickString(item, 'id'),
      name: this.pickString(item, 'name', 'nombre'),
      description: this.pickNullableString(item, 'description', 'descripcion'),
      location: this.pickString(item, 'location', 'ubicacion'),
      capacity: Number(this.pick(item, 'capacity', 'capacidad') ?? 0),
      isActive: this.pickBoolean(item, 'isActive', 'is_active'),
      allowsReservations: this.pickBoolean(item, 'allowsReservations', 'allows_reservations'),
      status: this.pick(item, 'status', 'estado') as ReservationStatus,
      createdAt,
      updatedAt: toDate(this.pick(item, 'updatedAt', 'updated_at')),
    };
  }

  private mapReservation(raw: unknown, fallback?: CreateReservationRequest): Reservation {
    const item = (raw ?? {}) as RawEntity;
    const startDate =
      toDate(this.pick(item, 'startDate', 'start_date')) ??
      toDate(fallback?.startDate) ??
      new Date();
    const endDate =
      toDate(this.pick(item, 'endDate', 'end_date')) ??
      toDate(fallback?.endDate) ??
      new Date(startDate.getTime() + 60 * 60 * 1000);

    return {
      id: this.pickString(item, 'id') || crypto.randomUUID(),
      meetingRoomId: this.pickString(item, 'meetingRoomId', 'meeting_room_id', 'roomId', 'room_id'),
      title: this.pickString(item, 'title', 'titulo'),
      description: this.pickNullableString(item, 'description', 'descripcion'),
      startDate,
      endDate,
      reservedByUserId: this.pickString(item, 'reservedByUserId', 'reserved_by_user_id', 'userId'),
      attendeesCount: Number(
        this.pick(item, 'attendeesCount', 'attendees_count') ?? fallback?.attendeesCount ?? 0,
      ),
      status: this.pickStatus(item, fallback?.status),
      createdAt: toDate(this.pick(item, 'createdAt', 'created_at')) ?? new Date(),
      updatedAt: toDate(this.pick(item, 'updatedAt', 'updated_at')),
    };
  }

  private pickStatus(item: RawEntity, fallback?: ReservationStatus): ReservationStatus {
    const value = String(this.pick(item, 'status') ?? fallback ?? 'RESERVED').toUpperCase();
    const statuses: ReservationStatus[] = [ReservationStatus.CANCELLED, ReservationStatus.COMPLETED, ReservationStatus.IN_PROGRESS, ReservationStatus.RESERVED];
    return statuses.includes(value as ReservationStatus)
      ? (value as ReservationStatus)
      : ReservationStatus.RESERVED;
  }

  private pick(item: RawEntity, ...keys: string[]): unknown {
    for (const key of keys) {
      if (item[key] !== undefined && item[key] !== null) return item[key];
    }
    return null;
  }

  private pickString(item: RawEntity, ...keys: string[]): string {
    return String(this.pick(item, ...keys) ?? '');
  }

  private pickNullableString(item: RawEntity, ...keys: string[]): string | null {
    const value = this.pick(item, ...keys);
    return value === null || value === undefined || value === '' ? null : String(value);
  }

  private pickBoolean(item: RawEntity, ...keys: string[]): boolean {
    const value = this.pick(item, ...keys);
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    return String(value ?? '').toLowerCase() === 'true';
  }
}
