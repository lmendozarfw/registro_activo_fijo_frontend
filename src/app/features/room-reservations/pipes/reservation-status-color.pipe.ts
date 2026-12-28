import { Pipe, PipeTransform } from '@angular/core';
import { ReservationStatus } from '../models/room-reservations.model';
import { STATUS_DOT_COLORS } from '../utils/room-reservations.utils';

@Pipe({ name: 'reservationStatusColor', standalone: true })
export class ReservationStatusColorPipe implements PipeTransform {
  transform(status: ReservationStatus | null | undefined): string {
    if (!status) return '#737373';
    return STATUS_DOT_COLORS[status] ?? '#737373';
  }
}
