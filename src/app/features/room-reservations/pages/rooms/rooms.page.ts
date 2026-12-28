import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonDirective } from 'primeng/button';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { Select } from 'primeng/select';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { SearchInputComponent } from '../../../../shared/components/search-input/search-input.component';
import { RoomCardComponent } from '../../components/room-card/room-card.component';
import { RoomFormDialogComponent } from '../../components/room-form-dialog/room-form-dialog.component';
import { MeetingRoom, MeetingRoomRequest, RoomStatusFilter } from '../../models/room-reservations.model';
import { RoomReservationsStore } from '../../stores/room-reservations.store';

type StatusOption = { label: string; value: RoomStatusFilter };

@Component({
  selector: 'app-rooms-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rooms.page.html',
  imports: [
    ReactiveFormsModule,
    PIcon,
    ButtonDirective,
    Select,
    SearchInputComponent,
    EmptyStateComponent,
    RoomCardComponent,
    RoomFormDialogComponent,
    ConfirmDialog,
  ],
  providers: [ConfirmationService],
})
export class RoomsPage {
  protected readonly store = inject(RoomReservationsStore);
  private readonly confirmationService = inject(ConfirmationService);

  protected readonly statusOptions: StatusOption[] = [
    { label: 'Todas', value: 'ALL' },
    { label: 'Activas', value: 'ACTIVE' },
    { label: 'Inactivas', value: 'INACTIVE' },
  ];

  protected readonly statusControl = new FormControl<RoomStatusFilter>('ALL', { nonNullable: true });

  protected readonly rooms = computed(() => this.store.filteredRooms());
  protected readonly emptyMessage = computed(() =>
    this.store.search() || this.store.statusFilter() !== 'ALL'
      ? 'No se encontraron salas con esos filtros'
      : 'No hay salas registradas',
  );

  private dialogVisibleState = false;
  private editingRoomState: MeetingRoom | null = null;

  constructor() {
    void this.store.loadRooms();
    this.statusControl.valueChanges.subscribe((value) => this.store.setStatusFilter(value));
  }

  protected get formVisible(): boolean {
    return this.dialogVisibleState;
  }

  protected set formVisible(value: boolean) {
    this.dialogVisibleState = value;
    if (!value) this.editingRoomState = null;
  }

  protected get selectedRoom(): MeetingRoom | null {
    return this.editingRoomState;
  }

  protected onSearch(value: string): void {
    this.store.setSearch(value);
  }

  protected reload(): void {
    void this.store.loadRooms();
  }

  protected openCreate(): void {
    this.editingRoomState = null;
    this.dialogVisibleState = true;
  }

  protected openEdit(room: MeetingRoom): void {
    this.editingRoomState = room;
    this.dialogVisibleState = true;
  }

  protected async saveRoom(payload: MeetingRoomRequest): Promise<void> {
    const current = this.editingRoomState;
    const ok = current
      ? await this.store.updateRoom(current.id, payload)
      : await this.store.createRoom(payload);
    if (ok) this.formVisible = false;
  }

  protected toggleStatus(room: MeetingRoom): void {
    const active = !room.active;
    this.confirmationService.confirm({
      header: active ? 'Activar sala' : 'Desactivar sala',
      message: active
        ? '¿Estás seguro de que deseas activar esta sala de juntas?'
        : '¿Estás seguro de que deseas desactivar esta sala de juntas?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: active ? 'Sí, activar' : 'Sí, desactivar',
      rejectLabel: 'Cancelar',
      accept: () => {
        void this.store.setRoomActive(room, active);
      },
    });
  }
}
