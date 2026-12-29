import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { LoaderService } from '../../../core/services/loader.service';
import { ToastService } from '../../../core/services/toast.service';
import { resolveErrorMessage } from '../../../core/utils/error.utils';
import {
  SaveTipRequest,
  TipActiveFilter,
  TipDetailDto,
  TipLandingFilter,
  TipListDto,
  TipTypeFilter,
} from '../models/tip-admin.model';
import { TipsAdminService } from '../services/tips-admin.service';
import { activeFilterToBoolean } from '../utils/tip.utils';

const PAGE_SIZE = 25;

type TipsAdminState = {
  items: TipListDto[];
  detail: TipDetailDto | null;
  type: TipTypeFilter;
  active: TipActiveFilter;
  showOnLandingPage: TipLandingFilter;
  search: string;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  detailLoading: boolean;
  saving: boolean;
  listError: string | null;
  detailError: string | null;
  detailNotFound: boolean;
  clientTips: TipDetailDto[];
};

export const TipsAdminStore = signalStore(
  { providedIn: 'root' },
  withState<TipsAdminState>({
    items: [],
    clientTips: [],
    detail: null,
    type: 'All',
    active: 'All',
    showOnLandingPage: 'All',
    search: '',
    hasMore: true,
    loading: false,
    loadingMore: false,
    detailLoading: false,
    saving: false,
    listError: null,
    detailError: null,
    detailNotFound: false,
  }),
  withMethods(
    (
      store,
      service = inject(TipsAdminService),
      toast = inject(ToastService),
      loader = inject(LoaderService),
    ) => {
      let listRequestId = 0;
      let detailRequestId = 0;

      return {
        async resetFilters(): Promise<void> {
          patchState(store, {
            type: 'All',
            active: 'All',
            showOnLandingPage: 'All',
            search: '',
          });
          await this.load(true);
        },

        async setType(type: TipTypeFilter): Promise<void> {
          patchState(store, { type });
          await this.load(true);
        },

        async setActive(active: TipActiveFilter): Promise<void> {
          patchState(store, { active });
          await this.load(true);
        },

        async setShowOnLandingPage(showOnLandingPage: TipLandingFilter): Promise<void> {
          patchState(store, { showOnLandingPage });
          await this.load(true);
        },

        async setSearch(search: string): Promise<void> {
          patchState(store, { search });
          await this.load(true);
        },

        addClientTip(tip: TipDetailDto) {
          if (store.clientTips().some(t => t.id === tip.id)) return;
          patchState(store, {clientTips: [...store.clientTips(), tip]});
        },

        async load(reset = true): Promise<void> {
          loader.show();
          const requestId = ++listRequestId;
          const currentItems = store.items();
          const type = store.type();
          const showOnLandingPage = store.showOnLandingPage();

          patchState(
            store,
            reset ? { loading: true, listError: null } : { loadingMore: true, listError: null },
          );

          try {
            const items = await firstValueFrom(
              service.getList({
                type: type === 'All' ? undefined : type,
                active: activeFilterToBoolean(store.active()),
                showOnLandingPage:
                  showOnLandingPage === 'All' ? undefined : showOnLandingPage === 'true',
                search: store.search().trim() || undefined,
                skip: reset ? 0 : currentItems.length,
                take: PAGE_SIZE,
              }),
            );
            if (requestId !== listRequestId) return;

            patchState(store, {
              items: reset ? items : [...currentItems, ...items],
              hasMore: items.length === PAGE_SIZE,
              loading: false,
              loadingMore: false,
            });
          } catch (error: unknown) {
            if (requestId !== listRequestId) return;

            const message = resolveErrorMessage(error, 'No se pudieron cargar los consejos');
            patchState(store, {
              loading: false,
              loadingMore: false,
              listError: message,
            });
            toast.error(message);
          } finally {
            loader.hide();
          }
        },

        async loadMore(): Promise<void> {
          if (store.loading() || store.loadingMore() || !store.hasMore()) return;
          await this.load(false);
        },

        async refresh(): Promise<void> {
          await this.load(true);
        },

        async loadDetail(id: string, force = false): Promise<void> {
          if (!force && store.detail()?.id === id) return;

          const requestId = ++detailRequestId;
          patchState(store, {
            detail: store.detail()?.id === id ? store.detail() : null,
            detailLoading: true,
            detailError: null,
            detailNotFound: false,
          });

          try {
            loader.show();
            const detail = await firstValueFrom(service.getDetail(id));
            if (requestId !== detailRequestId) return;

            patchState(store, { detail, detailLoading: false });
          } catch (error: unknown) {
            if (requestId !== detailRequestId) return;

            if (error instanceof HttpErrorResponse && error.status === 404) {
              patchState(store, {
                detail: null,
                detailLoading: false,
                detailNotFound: true,
              });
              return;
            }

            const message = resolveErrorMessage(error, 'No se pudo cargar el consejo');
            patchState(store, { detailLoading: false, detailError: message });
            toast.error(message);
          } finally {
            loader.hide();
          }
        },

        async create(data: SaveTipRequest): Promise<string | null> {
          patchState(store, { saving: true });
          try {
            loader.show();
            const id = await firstValueFrom(service.create(data));
            patchState(store, { saving: false });

            if (!id) {
              toast.warning('Consejo creado', 'No se recibió el identificador del consejo.');
              return null;
            }

            toast.success('Consejo creado');
            await this.load(true);
            return id;
          } catch (error: unknown) {
            const message = resolveErrorMessage(error, 'No se pudo crear el consejo');
            patchState(store, { saving: false });
            toast.error(message);
            return null;
          } finally {
            loader.hide();
          }
        },

        async update(id: string, data: SaveTipRequest): Promise<boolean> {
          patchState(store, { saving: true });
          try {
            loader.show();
            await firstValueFrom(service.update(id, data));
            patchState(store, { saving: false });
            toast.success('Consejo actualizado');
            await this.load(true);

            if (store.detail()?.id === id) {
              await this.loadDetail(id, true);
            }
            return true;
          } catch (error: unknown) {
            const message = resolveErrorMessage(error, 'No se pudo actualizar el consejo');
            patchState(store, { saving: false });
            toast.error(message);
            return false;
          } finally {
            loader.hide();
          }
        },

        async remove(id: string): Promise<boolean> {
          patchState(store, { saving: true });
          try {
            loader.show();
            await firstValueFrom(service.delete(id));
            patchState(store, { saving: false });
            toast.success('Consejo eliminado');
            if (store.detail()?.id === id) {
              this.clearDetail();
            }
            await this.load(true);
            return true;
          } catch (error: unknown) {
            const message = resolveErrorMessage(error, 'No se pudo eliminar el consejo');
            patchState(store, { saving: false });
            toast.error(message);
            return false;
          } finally {
            loader.hide();
          }
        },

        async activate(id: string): Promise<boolean> {
          return this.changeActiveState(id, 'activate');
        },

        async inactivate(id: string): Promise<boolean> {
          return this.changeActiveState(id, 'inactivate');
        },

        clearDetail(): void {
          detailRequestId++;
          patchState(store, {
            detail: null,
            detailLoading: false,
            detailError: null,
            detailNotFound: false,
          });
        },

        async changeActiveState(id: string, action: 'activate' | 'inactivate'): Promise<boolean> {
          patchState(store, { saving: true });
          try {
            loader.show();
            const request = action === 'activate' ? service.activate(id) : service.inactivate(id);
            await firstValueFrom(request);
            patchState(store, { saving: false });
            toast.success(action === 'activate' ? 'Consejo activado' : 'Consejo desactivado');
            await this.load(true);
            return true;
          } catch (error: unknown) {
            const message = resolveErrorMessage(
              error,
              action === 'activate'
                ? 'No se pudo activar el consejo'
                : 'No se pudo desactivar el consejo',
            );
            patchState(store, { saving: false });
            toast.error(message);
            return false;
          } finally {
            loader.hide();
          }
        },
      };
    },
  ),
);
