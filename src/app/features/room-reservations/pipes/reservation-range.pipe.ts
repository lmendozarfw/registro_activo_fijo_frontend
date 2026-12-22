import { Pipe, PipeTransform } from '@angular/core';
import { formatRange } from '../utils/room-reservations.utils';

@Pipe({ name: 'reservationRange', standalone: true })
export class ReservationRangePipe implements PipeTransform {
  transform(start: Date | null | undefined, end: Date | null | undefined): string {
    if (!start || !end) return '';
    return formatRange(start, end);
  }
}
