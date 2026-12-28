import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { PIcon } from '@primeicons/angular/p-icon';
import { ConfirmationService } from 'primeng/api';
import { ButtonDirective } from 'primeng/button';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Select } from 'primeng/select';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { SearchInputComponent } from '../../../../shared/components/search-input/search-input.component';
import { KioskCardComponent } from '../../components/kiosk-card/kiosk-card.component';
import { KioskFormDialogComponent } from '../../components/kiosk-form-dialog/kiosk-form-dialog.component';
import { MultimediaKiosk, MultimediaKioskRequest, RoomStatusFilter } from '../../models/room-reservations.model';
import { MultimediaKiosksStore } from '../../stores/multimedia-kiosks.store';

type StatusOption = { label: string; value: RoomStatusFilter };

@Component({
  selector: 'app-multimedia-kiosks-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './multimedia-kiosks.page.html',
  imports: [
    ReactiveFormsModule,
    PIcon,
    ButtonDirective,
    Select,
    SearchInputComponent,
    EmptyStateComponent,
    KioskCardComponent,
    KioskFormDialogComponent,
    ConfirmDialog,
  ],
  providers: [ConfirmationService],
})
export class MultimediaKiosksPage {
  protected readonly store = inject(MultimediaKiosksStore);
  private readonly confirmationService = inject(ConfirmationService);

  protected readonly statusOptions: StatusOption[] = [
    { label: 'Todos', value: 'ALL' },
    { label: 'Activos', value: 'ACTIVE' },
    { label: 'Inactivos', value: 'INACTIVE' },
  ];

  protected readonly statusControl = new FormControl<RoomStatusFilter>('ALL', { nonNullable: true });

  protected readonly kiosks = computed(() => this.store.filteredKiosks());
  protected readonly emptyMessage = computed(() =>
    this.store.search() || this.store.statusFilter() !== 'ALL'
      ? 'No se encontraron kioscos con esos filtros'
      : 'No hay kioscos registrados',
  );

  private dialogVisibleState = false;
  private editingKioskState: MultimediaKiosk | null = null;

  constructor() {
    void this.store.loadKiosks();
    this.statusControl.valueChanges.subscribe((value) => this.store.setStatusFilter(value));
  }

  protected get formVisible(): boolean {
    return this.dialogVisibleState;
  }

  protected set formVisible(value: boolean) {
    this.dialogVisibleState = value;
    if (!value) this.editingKioskState = null;
  }

  protected get selectedKiosk(): MultimediaKiosk | null {
    return this.editingKioskState;
  }

  protected onSearch(value: string): void {
    this.store.setSearch(value);
  }

  protected reload(): void {
    void this.store.loadKiosks();
  }

  protected openCreate(): void {
    this.editingKioskState = null;
    this.dialogVisibleState = true;
  }

  protected openEdit(kiosk: MultimediaKiosk): void {
    this.editingKioskState = kiosk;
    this.dialogVisibleState = true;
  }

  protected async saveKiosk(payload: MultimediaKioskRequest): Promise<void> {
    const current = this.editingKioskState;
    const ok = current
      ? await this.store.updateKiosk(current.id, payload)
      : await this.store.createKiosk(payload);
    if (ok) this.formVisible = false;
  }

  protected toggleStatus(kiosk: MultimediaKiosk): void {
    const active = !kiosk.active;
    this.confirmationService.confirm({
      header: active ? 'Activar kiosco' : 'Desactivar kiosco',
      message: active
        ? '¿Estás seguro de que deseas activar este kiosco multimedia?'
        : '¿Estás seguro de que deseas desactivar este kiosco multimedia?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: active ? 'Sí, activar' : 'Sí, desactivar',
      rejectLabel: 'Cancelar',
      accept: () => {
        void this.store.setKioskActive(kiosk, active);
      },
    });
  }
}
