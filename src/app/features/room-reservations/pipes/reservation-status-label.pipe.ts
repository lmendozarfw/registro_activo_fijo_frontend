import { Pipe, PipeTransform } from '@angular/core';
import { ReservationStatus } from '../models/room-reservations.model';
import { STATUS_LABELS } from '../utils/room-reservations.utils';

@Pipe({ name: 'reservationStatusLabel', standalone: true })
export class ReservationStatusLabelPipe implements PipeTransform {
  transform(status: ReservationStatus | null | undefined): string {
    if (!status) return '';
    return STATUS_LABELS[status] ?? status;
  }
}
