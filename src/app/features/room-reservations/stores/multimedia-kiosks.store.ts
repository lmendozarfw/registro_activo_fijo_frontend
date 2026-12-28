import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { endOfMonth, startOfMonth } from 'date-fns';
import { firstValueFrom } from 'rxjs';
import { LoaderService } from '../../../core/services/loader.service';
import { ToastService } from '../../../core/services/toast.service';
import { resolveErrorMessage } from '../../../core/utils/error.utils';
import {
  CreateKioskReservationRequest,
  MultimediaKiosk,
  MultimediaKioskRequest,
  Reservation,
  RoomStatusFilter,
  UpdateKioskReservationRequest,
} from '../models/room-reservations.model';
import { MultimediaKiosksService } from '../services/multimedia-kiosks.service';

type MultimediaKiosksState = {
  kiosks: MultimediaKiosk[];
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

const initialState: MultimediaKiosksState = {
  kiosks: [],
  reservations: [],
  range: currentMonth(),
  loading: false,
  saving: false,
  error: null,
  search: '',
  statusFilter: 'ALL',
};

export const MultimediaKiosksStore = signalStore(
  { providedIn: 'root' },
  withState<MultimediaKiosksState>(initialState),
  withComputed(({ kiosks, statusFilter }) => ({
    reservableKiosks: computed(() =>
      kiosks().filter((kiosk) => kiosk.active && kiosk.allowsReservations),
    ),
    activeKioskCount: computed(() => kiosks().filter((kiosk) => kiosk.active).length),
    filteredKiosks: computed(() => {
      const status = statusFilter();
      return kiosks().filter(
        (kiosk) => status === 'ALL' || (status === 'ACTIVE' ? kiosk.active : !kiosk.active),
      );
    }),
  })),
  withMethods(
    (
      store,
      service = inject(MultimediaKiosksService),
      toast = inject(ToastService),
      loader = inject(LoaderService),
    ) => {
      const patchKiosk = (id: string, changes: Partial<MultimediaKiosk>): void => {
        patchState(store, {
          kiosks: store.kiosks().map((kiosk) => (kiosk.id === id ? { ...kiosk, ...changes } : kiosk)),
        });
      };

      const patchReservation = (id: string, changes: Partial<Reservation>): void => {
        patchState(store, {
          reservations: store
            .reservations()
            .map((reservation) =>
              reservation.id === id ? { ...reservation, ...changes } : reservation,
            ),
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

      const fetchKiosks = async (): Promise<MultimediaKiosk[]> =>
        firstValueFrom(service.getKiosks(store.search().trim() || undefined));

      const fetchReservations = async (): Promise<Reservation[]> => {
        const { startDate, endDate } = store.range();
        const items = await firstValueFrom(service.getReservations(startDate, endDate));
        return items.filter((item) => item.multimediaKioskId != null);
      };

      return {
        async load(): Promise<void> {
          await runQuery('No se pudieron cargar los datos de kioscos', async () => {
            const [kiosks, reservations] = await Promise.all([fetchKiosks(), fetchReservations()]);
            patchState(store, { kiosks, reservations });
          });
        },

        async loadKiosks(): Promise<void> {
          await runQuery('No se pudieron cargar los kioscos', async () => {
            patchState(store, { kiosks: await fetchKiosks() });
          });
        },

        async loadReservations(): Promise<void> {
          await runQuery('No se pudieron cargar las reservaciones de kioscos', async () => {
            patchState(store, { reservations: await fetchReservations() });
          });
        },

        setSearch(search: string): void {
          patchState(store, { search });
          void this.loadKiosks();
        },

        setStatusFilter(statusFilter: RoomStatusFilter): void {
          patchState(store, { statusFilter });
        },

        setReservationRange(startDate: Date, endDate: Date): void {
          patchState(store, { range: { startDate, endDate } });
          void this.loadReservations();
        },

        async createKiosk(data: MultimediaKioskRequest): Promise<boolean> {
          return runMutation('No se pudo crear el kiosco', async () => {
            const id = await firstValueFrom(service.createKiosk(data));
            if (!data.active || !data.allowsReservations) {
              await firstValueFrom(service.updateKiosk(id, data));
            }
            patchState(store, { kiosks: await fetchKiosks() });
            toast.success('Kiosco registrado');
          });
        },

        async updateKiosk(id: string, data: MultimediaKioskRequest): Promise<boolean> {
          return runMutation('No se pudo actualizar el kiosco', async () => {
            await firstValueFrom(service.updateKiosk(id, data));
            patchKiosk(id, {
              name: data.name,
              description: data.description ?? null,
              active: data.active,
              allowsReservations: data.allowsReservations,
              color: data.color,
            });
            toast.success('Kiosco actualizado');
          });
        },

        async setKioskActive(kiosk: MultimediaKiosk, active: boolean): Promise<boolean> {
          return runMutation(
            active ? 'No se pudo activar el kiosco' : 'No se pudo desactivar el kiosco',
            async () => {
              await firstValueFrom(
                active ? service.activateKiosk(kiosk.id) : service.deactivateKiosk(kiosk.id),
              );
              patchKiosk(kiosk.id, { active });
              toast.success(active ? 'Kiosco activado' : 'Kiosco desactivado');
            },
          );
        },

        toggleKioskStatus(kiosk: MultimediaKiosk): Promise<boolean> {
          return this.setKioskActive(kiosk, !kiosk.active);
        },

        async createReservation(data: CreateKioskReservationRequest): Promise<boolean> {
          return runMutation('No se pudo crear la reservación del kiosco', async () => {
            await firstValueFrom(service.createReservation(data));
            patchState(store, { reservations: await fetchReservations() });
            toast.success('Reservación registrada');
          });
        },

        async updateReservation(id: string, data: UpdateKioskReservationRequest): Promise<boolean> {
          return runMutation('No se pudo actualizar la reservación del kiosco', async () => {
            const previous = store.reservations().find((item) => item.id === id);
            const updated = await firstValueFrom(service.updateReservation(id, data));
            patchReservation(id, {
              ...updated,
              assistants: updated.assistants.length ? updated.assistants : (previous?.assistants ?? []),
            });
            toast.success('Reservación actualizada');
          });
        },

        async cancelReservation(id: string): Promise<boolean> {
          return runMutation('No se pudo cancelar la reservación del kiosco', async () => {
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
