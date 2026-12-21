import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  computed,
  inject,
  input,
  model,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { format, getDay, isBefore, startOfToday } from 'date-fns';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonDirective } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { AuthStore } from '../../../auth/stores/auth.store';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { RoomReservationsStore } from '../../stores/room-reservations.store';
import {
  colorForIndex,
  colorForRoom,
  combineDateTime,
  formatRange,
  formatSlotDate,
  getAvailableRooms,
  getNextAvailableSlots,
  isRoomAvailable,
  nextBusinessDate,
} from '../../utils/room-reservations.utils';
import { ReservationStatus } from '../../models/room-reservations.model';

type FormMode = 'date' | 'room';

@Component({
  selector: 'app-reservation-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reservation-dialog.component.html',
  imports: [
    ReactiveFormsModule,
    PIcon,
    ButtonDirective,
    DatePickerModule,
    InputNumberModule,
    InputText,
    SelectModule,
    TextareaModule,
    FormDialogComponent,
  ],
})
export class ReservationDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly destroyRef = inject(DestroyRef);
  private readonly store = inject(RoomReservationsStore);
  private readonly authStore = inject(AuthStore);

  readonly visible = model(false);
  readonly preselectedDate = input<Date | null>(null);

  readonly minDate = startOfToday();
  readonly disabledDays = [0];
  readonly firstDayOfWeek = 1;

  readonly form = this.fb.group({
    mode: this.fb.control<FormMode>('date'),
    date: this.fb.control(format(nextBusinessDate(new Date()), 'yyyy-MM-dd'), {
      validators: [Validators.required],
    }),
    startTime: this.fb.control('09:00', { validators: [Validators.required] }),
    endTime: this.fb.control('10:00', { validators: [Validators.required] }),
    roomId: this.fb.control(''),
    title: this.fb.control('', {
      validators: [Validators.required, Validators.maxLength(120)],
    }),
    description: this.fb.control(''),
    attendeesCount: this.fb.control(1, {
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly rooms = this.store.rooms;
  readonly reservableRooms = this.store.reservableRooms;
  readonly saving = this.store.saving;

  readonly roomOptions = computed(() =>
    this.reservableRooms().map((room) => ({
      label: `${room.name} · ${room.location}`,
      value: room.id,
    })),
  );

  readonly start = computed(() => {
    const value = this.value();
    return combineDateTime(value.date ?? '', value.startTime ?? '');
  });

  readonly end = computed(() => {
    const value = this.value();
    return combineDateTime(value.date ?? '', value.endTime ?? '');
  });

  readonly isValidRange = computed(() => isBefore(this.start(), this.end()));

  readonly isSunday = computed(() => getDay(this.start()) === 0);

  readonly availableRooms = computed(() =>
    this.isValidRange() && !this.isSunday()
      ? getAvailableRooms(this.rooms(), this.start(), this.end(), this.store.reservations())
      : [],
  );

  readonly selectedRoom = computed(
    () => this.rooms().find((room) => room.id === this.value().roomId) ?? null,
  );

  readonly selectedColor = computed(() => {
    const room = this.selectedRoom();
    return room ? colorForRoom(this.rooms(), room.id) : colorForIndex(0);
  });

  readonly nextSlots = computed(() => {
    const room = this.selectedRoom();
    return room ? getNextAvailableSlots(room, this.store.reservations()) : [];
  });

  readonly hasConflict = computed(() => {
    const room = this.selectedRoom();
    if (!room || !this.isValidRange()) return false;
    return !isRoomAvailable(room, this.start(), this.end(), this.store.reservations());
  });

  readonly exceedsCapacity = computed(() => {
    const room = this.selectedRoom();
    return !!room && (this.value().attendeesCount ?? 0) > room.capacity;
  });

  readonly canSubmit = computed(
    () =>
      this.form.valid &&
      this.isValidRange() &&
      !this.isSunday() &&
      !!this.selectedRoom() &&
      !this.hasConflict() &&
      !this.exceedsCapacity() &&
      !this.saving(),
  );

  constructor() {
    this.form.controls.startTime.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((time) => {
        const end = this.form.controls.endTime.value;
        if (this.toMinutes(time) >= this.toMinutes(end)) {
          this.form.controls.endTime.setValue(this.fromMinutes(this.toMinutes(time) + 60));
        }
      });

    effect(() => {
      if (!this.visible()) return;
      const date = this.preselectedDate();
      if (date) this.form.controls.date.setValue(format(date, 'yyyy-MM-dd'));
    });

    effect(() => {
      if (this.value().mode !== 'date') return;
      const roomId = this.value().roomId;
      if (roomId && !this.availableRooms().some((room) => room.id === roomId)) {
        this.form.controls.roomId.setValue('', { emitEvent: false });
      }
    });
  }

  setMode(mode: FormMode): void {
    this.form.controls.mode.setValue(mode);
  }

  selectRoom(roomId: string): void {
    this.form.controls.roomId.setValue(roomId);
  }

  selectSlot(slot: { start: Date; end: Date }): void {
    this.form.patchValue({
      date: format(slot.start, 'yyyy-MM-dd'),
      startTime: format(slot.start, 'HH:mm'),
      endTime: format(slot.end, 'HH:mm'),
    });
  }

  colorForRoom(roomId: string): string {
    return colorForRoom(this.rooms(), roomId).primary;
  }

  colorForIndex(index: number): string {
    return colorForIndex(index).primary;
  }

  formatSlotDate(value: Date): string {
    return formatSlotDate(value);
  }

  formatRange(start: Date, end: Date): string {
    return formatRange(start, end);
  }

  time(value: Date): string {
    return format(value, 'HH:mm');
  }

  timeDate(value: Date): string {
    return format(value, 'yyyy-MM-dd');
  }

  async submit(): Promise<void> {
    if (!this.canSubmit()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const created = await this.store.create({
      meetingRoomId: value.roomId,
      title: value.title.trim(),
      description: value.description.trim() || null,
      startDate: this.start().toISOString(),
      endDate: this.end().toISOString(),
      reservedByUserId: this.authStore.user()?.id ?? '',
      attendeesCount: value.attendeesCount,
      status: ReservationStatus.RESERVED,
    });

    if (!created) return;

    this.visible.set(false);
    this.form.reset({
      mode: value.mode,
      date: format(nextBusinessDate(new Date()), 'yyyy-MM-dd'),
      startTime: '09:00',
      endTime: '10:00',
      roomId: '',
      title: '',
      description: '',
      attendeesCount: 1,
    });
  }

  private toMinutes(value: string): number {
    const [hour, minute] = value.split(':').map(Number);
    return (hour ?? 0) * 60 + (minute ?? 0);
  }

  private fromMinutes(value: number): string {
    const normalized = Math.min(value, 23 * 60 + 59);
    const hour = Math.floor(normalized / 60);
    const minute = normalized % 60;
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }
}
