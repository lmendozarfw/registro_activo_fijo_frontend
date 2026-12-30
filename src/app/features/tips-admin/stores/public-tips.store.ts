import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { resolveErrorMessage } from '../../../core/utils/error.utils';
import { TipDetailDto } from '../models/tip-admin.model';
import { TipsAdminService } from '../services/tips-admin.service';

type PublicTipsState = {
  items: TipDetailDto[];
  loading: boolean;
  error: string | null;
};

export const PublicTipsStore = signalStore(
  { providedIn: 'root' },
  withState<PublicTipsState>({
    items: [],
    loading: false,
    error: null,
  }),
  withMethods((store, service = inject(TipsAdminService)) => {
    let requestId = 0;

    return {
      async load(): Promise<void> {
        const currentId = ++requestId;
        patchState(store, { loading: true, error: null });

        try {
          const items = await firstValueFrom(service.getPublic());
          if (currentId !== requestId) return;

          const fetchedIds = new Set(items.map((item) => item.id));
          const merged = [
            ...items,
            ...store.items().filter((item) => !fetchedIds.has(item.id)),
          ];
          patchState(store, { items: merged, loading: false });
        } catch (error: unknown) {
          if (currentId !== requestId) return;
          patchState(store, {
            loading: false,
            error: resolveErrorMessage(error, 'No se pudieron cargar los consejos'),
          });
        }
      },

      addTip(tip: TipDetailDto): void {
        if (store.items().some((item) => item.id === tip.id)) return;
        patchState(store, { items: [tip, ...store.items()] });
      },
    };
  }),
);
