import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { LoaderService } from '../../../core/services/loader.service';
import { ToastService } from '../../../core/services/toast.service';
import { resolveErrorMessage } from '../../../core/utils/error.utils';
import {
  CreateReservationRequest,
  MeetingRoom,
  MeetingRoomRequest,
  Reservation,
  RoomStatusFilter,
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
  search: string;
  statusFilter: RoomStatusFilter;
};

const initialState: RoomReservationsState = {
  rooms: [],
  reservations: [],
  loading: false,
  saving: false,
  demoMode: false,
  error: null,
  search: '',
  statusFilter: 'ALL',
};

export const RoomReservationsStore = signalStore(
  { providedIn: 'root' },
  withState<RoomReservationsState>(initialState),
  withComputed(({ rooms, reservations, search, statusFilter }) => ({
    reservableRooms: computed(() => rooms().filter((room) => room.isActive && room.allowsReservations)),
    activeRoomCount: computed(() => rooms().filter((room) => room.isActive).length),
    filteredRooms: computed(() => {
      const term = search().trim().toLowerCase();
      const status = statusFilter();

      return rooms().filter((room) => {
        const matchesTerm =
          !term ||
          room.name.toLowerCase().includes(term) ||
          (room.description ?? '').toLowerCase().includes(term) ||
          room.location.toLowerCase().includes(term);
        const matchesStatus =
          status === 'ALL' || (status === 'ACTIVE' ? room.isActive : !room.isActive);
        return matchesTerm && matchesStatus;
      });
    }),
  })),
  withMethods(
    (
      store,
      service = inject(RoomReservationsService),
      toast = inject(ToastService),
      loader = inject(LoaderService),
    ) => ({
      async load(): Promise<void> {
        patchState(store, { loading: true, error: null });
        try {
          const [rooms, reservations] = await Promise.all([
            firstValueFrom(service.getRooms()),
            firstValueFrom(service.getReservations()),
          ]);

          if (!rooms.length) throw new Error('No rooms returned');

          patchState(store, { rooms, reservations, loading: false, demoMode: false, error: null });
        } catch {
          const rooms = createDemoRooms();
          const reservations = createDemoReservations(rooms);
          patchState(store, { rooms, reservations, loading: false, demoMode: true, error: null });
          toast.info(
            'Modo demostración',
            'Se muestran datos de ejemplo hasta conectar el servicio de reservaciones.',
          );
        }
      },

      setSearch(search: string): void {
        patchState(store, { search });
      },

      setStatusFilter(statusFilter: RoomStatusFilter): void {
        patchState(store, { statusFilter });
      },

      async createRoom(data: MeetingRoomRequest): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        loader.show();
        try {
          const room = store.demoMode()
            ? this.buildLocalRoom(data)
            : await firstValueFrom(service.createRoom(data));

          patchState(store, { rooms: [room, ...store.rooms()], saving: false });
          toast.success('Sala creada');
          return true;
        } catch (error) {
          const message = resolveErrorMessage(error, 'No se pudo crear la sala');
          patchState(store, { saving: false, error: message });
          toast.error(message);
          return false;
        } finally {
          loader.hide();
        }
      },

      async updateRoom(id: string, data: MeetingRoomRequest): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        loader.show();
        try {
          const updated = store.demoMode()
            ? { ...(store.rooms().find((room) => room.id === id) ?? this.buildLocalRoom(data, id)), ...this.toRoomPatch(data) }
            : await firstValueFrom(service.updateRoom(id, data));

          patchState(store, {
            rooms: store.rooms().map((room) => (room.id === id ? { ...room, ...updated } : room)),
            saving: false,
          });
          toast.success('Sala actualizada');
          return true;
        } catch (error) {
          const message = resolveErrorMessage(error, 'No se pudo actualizar la sala');
          patchState(store, { saving: false, error: message });
          toast.error(message);
          return false;
        } finally {
          loader.hide();
        }
      },

      async toggleRoomStatus(room: MeetingRoom): Promise<boolean> {
        const nextActive = !room.isActive;
        patchState(store, { saving: true, error: null });
        loader.show();
        try {
          if (!store.demoMode()) {
            await firstValueFrom(service.setRoomActive(room.id, nextActive));
          }
          patchState(store, {
            rooms: store.rooms().map((item) => (item.id === room.id ? { ...item, isActive: nextActive } : item)),
            saving: false,
          });
          toast.success(nextActive ? 'Sala activada' : 'Sala desactivada');
          return true;
        } catch (error) {
          const message = resolveErrorMessage(error, 'No se pudo actualizar el estado de la sala');
          patchState(store, { saving: false, error: message });
          toast.error(message);
          return false;
        } finally {
          loader.hide();
        }
      },

      async create(request: CreateReservationRequest): Promise<boolean> {
        patchState(store, { saving: true });
        if (store.demoMode()) {
          const room = store.rooms().find((item) => item.id === request.meetingRoomId);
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
            color: room?.color ?? '#f33a20',
            createdAt: new Date(),
            updatedAt: null,
          };
          patchState(store, { reservations: [...store.reservations(), reservation], saving: false });
          toast.success('Reservación agregada', `${request.title} quedó en el calendario.`);
          return true;
        }

        try {
          const reservation = await firstValueFrom(service.createReservation(request));
          patchState(store, { reservations: [...store.reservations(), reservation], saving: false });
          toast.success('Reservación agregada', `${request.title} quedó en el calendario.`);
          return true;
        } catch (error) {
          patchState(store, { saving: false });
          toast.error('No se pudo guardar', resolveErrorMessage(error, 'Revisa la información e inténtalo de nuevo.'));
          return false;
        }
      },

      buildLocalRoom(data: MeetingRoomRequest, id: string = crypto.randomUUID()): MeetingRoom {
        return {
          id,
          ...this.toRoomPatch(data),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      },

      toRoomPatch(data: MeetingRoomRequest): Omit<MeetingRoom, 'id' | 'createdAt' | 'updatedAt'> {
        return {
          name: data.name,
          description: data.description ?? null,
          location: data.location,
          capacity: data.capacity,
          isActive: data.active,
          allowsReservations: data.allowsReservations,
          color: data.color,
        };
      },
    }),
  ),
);
