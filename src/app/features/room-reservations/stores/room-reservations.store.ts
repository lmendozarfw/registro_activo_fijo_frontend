import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { endOfMonth, startOfMonth } from 'date-fns';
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
  UpdateReservationRequest,
} from '../models/room-reservations.model';
import { RoomReservationsService } from '../services/room-reservations.service';

type RoomReservationsState = {
  rooms: MeetingRoom[];
  reservations: Reservation[];
  range: { startDate: Date; endDate: Date };
  loading: boolean;
  saving: boolean;
  error: string | null;
  search: string;
  statusFilter: RoomStatusFilter;
};

const currentMonth = () => ({
  startDate: startOfMonth(new Date()),
  endDate: endOfMonth(new Date()),
});

const initialState: RoomReservationsState = {
  rooms: [],
  reservations: [],
  range: currentMonth(),
  loading: false,
  saving: false,
  error: null,
  search: '',
  statusFilter: 'ALL',
};

export const RoomReservationsStore = signalStore(
  { providedIn: 'root' },
  withState<RoomReservationsState>(initialState),
  withComputed(({ rooms, statusFilter }) => ({
    reservableRooms: computed(() => rooms().filter((room) => room.active && room.allowsReservations)),
    activeRoomCount: computed(() => rooms().filter((room) => room.active).length),
    filteredRooms: computed(() => {
      const status = statusFilter();
      return rooms().filter((room) => status === 'ALL' || (status === 'ACTIVE' ? room.active : !room.active));
    }),
  })),
  withMethods(
    (
      store,
      service = inject(RoomReservationsService),
      toast = inject(ToastService),
      loader = inject(LoaderService),
    ) => {
      const toRoomChanges = (data: MeetingRoomRequest): Omit<MeetingRoom, 'id' | 'createdAt' | 'updatedAt'> => ({
        name: data.name,
        description: data.description ?? null,
        location: data.location,
        capacity: data.capacity,
        active: data.active,
        allowsReservations: data.allowsReservations,
        color: data.color,
      });

      const patchRoom = (id: string, changes: Partial<MeetingRoom>): void => {
        patchState(store, {
          rooms: store.rooms().map((room) => (room.id === id ? { ...room, ...changes } : room)),
        });
      };

      const patchReservation = (id: string, changes: Partial<Reservation>): void => {
        patchState(store, {
          reservations: store
            .reservations()
            .map((reservation) => (reservation.id === id ? { ...reservation, ...changes } : reservation)),
        });
      };

      const runQuery = async (fallbackError: string, action: () => Promise<void>): Promise<void> => {
        patchState(store, { loading: true, error: null });
        try {
          await action();
        } catch (error) {
          patchState(store, { error: resolveErrorMessage(error, fallbackError) });
        } finally {
          patchState(store, { loading: false });
        }
      };

      const runMutation = async (
        fallbackError: string,
        action: () => Promise<void>,
      ): Promise<boolean> => {
        patchState(store, { saving: true, error: null });
        loader.show();
        try {
          await action();
          return true;
        } catch (error) {
          const message = resolveErrorMessage(error, fallbackError);
          patchState(store, { error: message });
          toast.error(message);
          return false;
        } finally {
          patchState(store, { saving: false });
          loader.hide();
        }
      };

      const fetchRooms = async (): Promise<MeetingRoom[]> =>
        firstValueFrom(service.getRooms(store.search().trim() || undefined));

      const fetchReservations = async (): Promise<Reservation[]> => {
        const { startDate, endDate } = store.range();
        const items = await firstValueFrom(service.getReservations(startDate, endDate));
        console.log({items});
        return items;
      };

      return {
        async load(): Promise<void> {
          await runQuery('No se pudieron cargar los datos', async () => {
            const [rooms, reservations] = await Promise.all([fetchRooms(), fetchReservations()]);
            patchState(store, { rooms, reservations });
          });
        },

        async loadRooms(): Promise<void> {
          await runQuery('No se pudieron cargar las salas', async () => {
            patchState(store, { rooms: await fetchRooms() });
          });
        },

        async loadReservations(): Promise<void> {
          await runQuery('No se pudieron cargar las reservaciones', async () => {
            patchState(store, { reservations: await fetchReservations() });
          });
        },

        setSearch(search: string): void {
          patchState(store, { search });
          void this.loadRooms();
        },

        setStatusFilter(statusFilter: RoomStatusFilter): void {
          patchState(store, { statusFilter });
        },

        setReservationRange(startDate: Date, endDate: Date): void {
          patchState(store, { range: { startDate, endDate } });
          void this.loadReservations();
        },

        async createRoom(data: MeetingRoomRequest): Promise<boolean> {
          return runMutation('No se pudo crear la sala', async () => {
            await firstValueFrom(service.createRoom(data));
            patchState(store, { rooms: await fetchRooms() });
            toast.success('Sala registrada');
          });
        },

        async updateRoom(id: string, data: MeetingRoomRequest): Promise<boolean> {
          return runMutation('No se pudo actualizar la sala', async () => {
            await firstValueFrom(service.updateRoom(id, data));
            patchRoom(id, toRoomChanges(data));
            toast.success('Sala actualizada');
          });
        },

        async setRoomActive(room: MeetingRoom, active: boolean): Promise<boolean> {
          return runMutation(
            active ? 'No se pudo activar la sala' : 'No se pudo desactivar la sala',
            async () => {
              await firstValueFrom(
                active ? service.activateRoom(room.id) : service.deactivateRoom(room.id),
              );
              patchRoom(room.id, { active });
              toast.success(active ? 'Sala activada' : 'Sala desactivada');
            },
          );
        },

        toggleRoomStatus(room: MeetingRoom): Promise<boolean> {
          return this.setRoomActive(room, !room.active);
        },

        async createReservation(data: CreateReservationRequest): Promise<boolean> {
          return runMutation('No se pudo crear la reservación', async () => {
            await firstValueFrom(service.createReservation(data));
            patchState(store, { reservations: await fetchReservations() });
            toast.success('Reservación registrada');
          });
        },

        async updateReservation(id: string, data: UpdateReservationRequest): Promise<boolean> {
          return runMutation('No se pudo actualizar la reservación', async () => {
            const previous = store.reservations().find((item) => item.id === id);
            const updated = await firstValueFrom(service.updateReservation(id, data));
            const assistants = data.assistants
              ? data.assistants.map((assistant) => ({
                  idReservation: id,
                  idEmployee: assistant.idEmployee,
                  isRequired: assistant.isRequired,
                  employeeFullName: previous?.assistants.find(
                    (item) => item.idEmployee === assistant.idEmployee,
                  )?.employeeFullName,
                }))
              : (previous?.assistants ?? []);
            patchReservation(id, { ...updated, assistants });
            toast.success('Reservación actualizada');
          });
        },

        async cancelReservation(id: string): Promise<boolean> {
          return runMutation('No se pudo cancelar la reservación', async () => {
            await firstValueFrom(service.cancelReservation(id));
            patchState(store, {
              reservations: store.reservations().filter((item) => item.id !== id),
            });
            toast.success('Reservación cancelada');
          });
        },
      };
    },
  ),
);
