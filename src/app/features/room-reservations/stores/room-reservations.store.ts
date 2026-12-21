import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../../../core/services/toast.service';
import { resolveErrorMessage } from '../../../core/utils/error.utils';
import {
  CreateReservationRequest,
  MeetingRoom,
  Reservation,
} from '../models/room-reservations.model';
import { RoomReservationsService } from '../services/room-reservations.service';
import { createDemoReservations, createDemoRooms, toDate } from '../utils/room-reservations.utils';

type RoomReservationsState = {
  rooms: MeetingRoom[];
  reservations: Reservation[];
  loading: boolean;
  saving: boolean;
  demoMode: boolean;
  error: string | null;
};

const initialState: RoomReservationsState = {
  rooms: [],
  reservations: [],
  loading: false,
  saving: false,
  demoMode: false,
  error: null,
};

export const RoomReservationsStore = signalStore(
  { providedIn: 'root' },
  withState<RoomReservationsState>(initialState),
  withComputed(({ rooms, reservations }) => ({
    reservableRooms: computed(() =>
      rooms().filter((room) => room.isActive && room.allowsReservations),
    ),
    activeRoomCount: computed(() => rooms().filter((room) => room.isActive).length),
  })),
  withMethods((store, service = inject(RoomReservationsService), toast = inject(ToastService)) => ({
    async load(): Promise<void> {
      patchState(store, { loading: true, error: null });

      try {
        const [rooms, reservations] = await Promise.all([
          firstValueFrom(service.getRooms()),
          firstValueFrom(service.getReservations()),
        ]);

        if (!rooms.length) throw new Error('No rooms returned');

        patchState(store, {
          rooms,
          reservations,
          loading: false,
          demoMode: false,
          error: null,
        });
      } catch {
        const rooms = createDemoRooms();
        const reservations = createDemoReservations(rooms);
        patchState(store, {
          rooms,
          reservations,
          loading: false,
          demoMode: true,
          error: null,
        });
        toast.info(
          'Modo demostración',
          'Se muestran datos de ejemplo hasta conectar el servicio de reservaciones.',
        );
      }
    },

    async create(request: CreateReservationRequest): Promise<boolean> {
      patchState(store, { saving: true });

      if (store.demoMode()) {
        const reservation: Reservation = {
          id: crypto.randomUUID(),
          meetingRoomId: request.meetingRoomId,
          title: request.title,
          description: request.description ?? null,
          startDate: toDate(request.startDate) ?? new Date(),
          endDate: toDate(request.endDate) ?? new Date(),
          reservedByUserId: request.reservedByUserId,
          attendeesCount: request.attendeesCount,
          status: request.status,
          createdAt: new Date(),
          updatedAt: null,
        };
        patchState(store, {
          reservations: [...store.reservations(), reservation],
          saving: false,
        });
        toast.success('Reservación agregada', `${request.title} quedó en el calendario.`);
        return true;
      }

      try {
        const reservation = await firstValueFrom(service.createReservation(request));
        patchState(store, {
          reservations: [...store.reservations(), reservation],
          saving: false,
        });
        toast.success('Reservación agregada', `${request.title} quedó en el calendario.`);
        return true;
      } catch (error: unknown) {
        patchState(store, { saving: false });
        toast.error(
          'No se pudo guardar',
          resolveErrorMessage(error, 'Revisa la información e inténtalo de nuevo.'),
        );
        return false;
      }
    },
  })),
);
