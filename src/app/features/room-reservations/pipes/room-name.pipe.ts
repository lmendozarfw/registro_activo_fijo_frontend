import { Pipe, PipeTransform } from '@angular/core';
import { MeetingRoom } from '../models/room-reservations.model';

@Pipe({ name: 'roomName', standalone: true })
export class RoomNamePipe implements PipeTransform {
  transform(roomId: string | null | undefined, rooms: MeetingRoom[] | null | undefined): string {
    if (!roomId) return 'Sala sin asignar';
    return rooms?.find((room) => room.id === roomId)?.name ?? 'Sala sin asignar';
  }
}
