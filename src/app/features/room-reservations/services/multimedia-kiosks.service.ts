import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { unwrapId } from '../../../core/utils/id.utils';
import {
  AvailableSlot,
  AvailableTimeSlotDto,
  CreateKioskReservationRequest,
  MultimediaKiosk,
  MultimediaKioskDto,
  MultimediaKioskRequest,
  MultimediaKioskSelectorDto,
  Reservation,
  ReservationDto,
  UpdateKioskReservationRequest,
} from '../models/room-reservations.model';
import { toDate, toMultimediaKiosk, toReservation } from '../utils/room-reservations.utils';

@Injectable({ providedIn: 'root' })
export class MultimediaKiosksService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/MultimediaKiosks`;
  private readonly reservationsEndpoint = `${environment.apiUrl}/MultimediaKiosk/reservations`;

  getKiosks(search?: string): Observable<MultimediaKiosk[]> {
    return this.http
      .get<MultimediaKioskDto[]>(this.endpoint, { params: this.params({ search }) })
      .pipe(map((kiosks) => kiosks.map(toMultimediaKiosk)));
  }

  getActiveKiosks(search?: string): Observable<MultimediaKiosk[]> {
    return this.http
      .get<MultimediaKioskDto[]>(`${this.endpoint}/active`, { params: this.params({ search }) })
      .pipe(map((kiosks) => kiosks.map(toMultimediaKiosk)));
  }

  getSelectorKiosks(): Observable<MultimediaKioskSelectorDto[]> {
    return this.http.get<MultimediaKioskSelectorDto[]>(`${this.endpoint}/selector`);
  }

  createKiosk(data: MultimediaKioskRequest): Observable<string> {
    return this.http
      .post(this.endpoint, this.kioskBody(data), { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  updateKiosk(id: string, data: MultimediaKioskRequest): Observable<void> {
    return this.http.put<void>(`${this.endpoint}/${id}`, this.kioskBody(data));
  }

  activateKiosk(id: string): Observable<void> {
    return this.http.patch<void>(`${this.endpoint}/${id}/active`, {});
  }

  deactivateKiosk(id: string): Observable<void> {
    return this.http.patch<void>(`${this.endpoint}/${id}/inactive`, {});
  }

  getAvailableKiosks(startDate: Date, endDate: Date): Observable<MultimediaKiosk[]> {
    return this.http
      .get<MultimediaKioskDto[]>(`${this.endpoint}/available`, {
        params: this.params({ startDate: startDate.toISOString(), endDate: endDate.toISOString() }),
      })
      .pipe(map((kiosks) => kiosks.map(toMultimediaKiosk)));
  }

  getAvailableTimeSlots(kioskId: string, date?: string): Observable<AvailableSlot[]> {
    return this.http
      .get<AvailableTimeSlotDto[]>(`${this.endpoint}/${kioskId}/available-time-slots`, {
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
      .get<ReservationDto[]>(this.reservationsEndpoint, {
        params: this.params({ startDate: startDate.toISOString(), endDate: endDate.toISOString() }),
      })
      .pipe(
        map((reservations) =>
          reservations.filter((item) => item.multimediaKioskId != null).map(toReservation),
        ),
      );
  }

  createReservation(data: CreateKioskReservationRequest): Observable<string> {
    const body: Record<string, unknown> = {
      multimediaKioskId: data.multimediaKioskId,
      title: data.title,
      location: data.location,
      description: data.description ?? null,
      startDate: data.startDate,
      endDate: data.endDate,
      reservedByUserId: data.reservedByUserId,
      attendeesCount: data.attendeesCount,
    };
    if (data.assistants?.length) body['assistants'] = data.assistants;

    return this.http
      .post(this.reservationsEndpoint, body, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  updateReservation(id: string, data: UpdateKioskReservationRequest): Observable<Reservation> {
    const body: UpdateKioskReservationRequest = {
      title: data.title,
      location: data.location,
      description: data.description ?? null,
      startDate: data.startDate,
      endDate: data.endDate,
      attendeesCount: data.attendeesCount,
    };
    return this.http
      .put<ReservationDto>(`${this.reservationsEndpoint}/${id}`, body)
      .pipe(map(toReservation));
  }

  cancelReservation(id: string): Observable<void> {
    return this.http.patch<void>(`${this.reservationsEndpoint}/${id}/cancel`, {});
  }

  private kioskBody(data: MultimediaKioskRequest): MultimediaKioskRequest {
    return {
      name: data.name,
      description: data.description ?? null,
      active: data.active,
      allowsReservations: data.allowsReservations,
      color: data.color,
    };
  }

  private params(values: Record<string, string | undefined>): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(values)) {
      if (value) params = params.set(key, value);
    }
    return params;
  }
}
