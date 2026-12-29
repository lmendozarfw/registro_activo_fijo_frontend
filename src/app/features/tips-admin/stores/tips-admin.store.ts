import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { LoaderService } from '../../../core/services/loader.service';
import { ToastService } from '../../../core/services/toast.service';
import { SaveTipRequest, TipAdminDto } from '../models/tip-admin.model';
import { TipsAdminService } from '../services/tips-admin.service';

const PAGE_SIZE = 25;

type TipsAdminState = {
  items: TipAdminDto[];
  detail: TipAdminDto | null;
  search: string;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  detailLoading: boolean;
  saving: boolean;
  listError: string | null;
  detailError: string | null;
};

export const TipsAdminStore = signalStore(
  { providedIn: 'root' },
  withState<TipsAdminState>({
    items: [],
    detail: null,
    search: '',
    hasMore: true,
    loading: false,
    loadingMore: false,
    detailLoading: false,
    saving: false,
    listError: null,
    detailError: null,
  }),
  withMethods((store, service = inject(TipsAdminService), toast = inject(ToastService), loader = inject(LoaderService)) => ({
    async resetFilters(): Promise<void> {
      patchState(store, { search: '' });
      await this.load(true);
    },

    async setSearch(search: string): Promise<void> {
      patchState(store, { search });
      await this.load(true);
    },

    async load(reset = true): Promise<void> {
      const current = store.items();
      patchState(store, reset ? { loading: true, listError: null } : { loadingMore: true, listError: null });
      loader.show();
      try {
        const items = await firstValueFrom(
          service.getList({
            search: store.search().trim() || undefined,
            skip: reset ? 0 : current.length,
            take: PAGE_SIZE,
          }),
        );
        patchState(store, {
          items: reset ? items : [...current, ...items],
          hasMore: items.length === PAGE_SIZE,
          loading: false,
          loadingMore: false,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudieron cargar los consejos';
        patchState(store, { loading: false, loadingMore: false, listError: message });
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

    async loadDetail(id: string): Promise<void> {
      patchState(store, { detailLoading: true, detailError: null, detail: null });
      loader.show();
      try {
        const detail = await firstValueFrom(service.getDetail(id));
        patchState(store, { detail, detailLoading: false });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudo cargar el consejo';
        patchState(store, { detailLoading: false, detailError: message });
        toast.error(message);
      } finally {
        loader.hide();
      }
    },

    async create(data: SaveTipRequest): Promise<string | null> {
      patchState(store, { saving: true });
      loader.show();
      try {
        const id = await firstValueFrom(service.create(data));
        patchState(store, { saving: false });
        toast.success('Consejo creado');
        return id;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudo crear el consejo';
        patchState(store, { saving: false });
        toast.error(message);
        return null;
      } finally {
        loader.hide();
      }
    },

    async update(id: string, data: SaveTipRequest): Promise<boolean> {
      patchState(store, { saving: true });
      loader.show();
      try {
        await firstValueFrom(service.update(id, data));
        patchState(store, { saving: false });
        toast.success('Consejo actualizado');
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudo actualizar el consejo';
        patchState(store, { saving: false });
        toast.error(message);
        return false;
      } finally {
        loader.hide();
      }
    },

    async remove(id: string): Promise<boolean> {
      loader.show();
      try {
        await firstValueFrom(service.delete(id));
        toast.success('Consejo eliminado');
        await this.load(true);
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudo eliminar el consejo';
        toast.error(message);
        return false;
      } finally {
        loader.hide();
      }
    },

    clearDetail(): void {
      patchState(store, { detail: null, detailError: null, detailLoading: false });
    },
  })),
);
