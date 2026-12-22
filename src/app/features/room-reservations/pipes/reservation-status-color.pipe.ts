import { Pipe, PipeTransform } from '@angular/core';
import { ReservationStatus } from '../models/room-reservations.model';

const STATUS_DOT_COLORS: Record<ReservationStatus, string> = {
  [ReservationStatus.RESERVED]: '#f33a20',
  [ReservationStatus.IN_PROGRESS]: '#059669',
  [ReservationStatus.COMPLETED]: '#2563eb',
  [ReservationStatus.CANCELLED]: '#737373',
};

@Pipe({ name: 'reservationStatusColor', standalone: true })
export class ReservationStatusColorPipe implements PipeTransform {
  transform(status: ReservationStatus | null | undefined): string {
    if (!status) return '#737373';
    return STATUS_DOT_COLORS[status] ?? '#737373';
  }
}
