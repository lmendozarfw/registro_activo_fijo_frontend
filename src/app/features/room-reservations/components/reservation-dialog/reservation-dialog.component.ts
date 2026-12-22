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
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { format, getDay, isBefore, startOfToday } from 'date-fns';
import { catchError, of, switchMap } from 'rxjs';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonDirective } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { AuthStore } from '../../../auth/stores/auth.store';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { AvailableSlot, MeetingRoom } from '../../models/room-reservations.model';
import { RoomReservationsService } from '../../services/room-reservations.service';
import { RoomReservationsStore } from '../../stores/room-reservations.store';
import {
  colorForIndex,
  colorForRoom,
  combineDateTime,
  formatRange,
  formatSlotDate,
  nextBusinessDate,
  reservationsOverlap,
} from '../../utils/room-reservations.utils';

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
  private readonly service = inject(RoomReservationsService);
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

  readonly availableRooms = toSignal(
    toObservable(
      computed(() => ({
        start: this.start(),
        end: this.end(),
        enabled: this.visible() && this.isValidRange() && !this.isSunday(),
      })),
    ).pipe(
      switchMap(({ start, end, enabled }) =>
        enabled
          ? this.service.getAvailableRooms(start, end).pipe(catchError(() => of<MeetingRoom[]>([])))
          : of<MeetingRoom[]>([]),
      ),
    ),
    { initialValue: [] as MeetingRoom[] },
  );

  readonly availableSlots = toSignal(
    toObservable(
      computed(() => ({
        roomId: this.value().roomId ?? '',
        date: this.value().date ?? '',
        enabled: this.visible() && this.value().mode === 'room' && !!this.value().roomId,
      })),
    ).pipe(
      switchMap(({ roomId, date, enabled }) =>
        enabled
          ? this.service
            .getAvailableTimeSlots(roomId, date)
            .pipe(catchError(() => of<AvailableSlot[]>([])))
          : of<AvailableSlot[]>([]),
      ),
    ),
    { initialValue: [] as AvailableSlot[] },
  );

  readonly selectedRoom = computed(
    () => this.rooms().find((room) => room.id === this.value().roomId) ?? null,
  );

  readonly selectedColor = computed(() => {
    const room = this.selectedRoom();
    return room ? colorForRoom(this.rooms(), room.id) : colorForIndex(0);
  });

  readonly hasConflict = computed(() => {
    const room = this.selectedRoom();
    if (!room || !this.isValidRange()) return false;
    return reservationsOverlap(this.start(), this.end(), this.store.reservations(), room.id);
  });

  readonly exceedsCapacity = computed(() => {
    const room = this.selectedRoom();
    return !!room && (this.value().attendeesCount ?? 0) > room.capacity;
  });

  readonly canSubmit = computed(() => {
    return (
      this.form.valid &&
      this.isValidRange() &&
      !this.isSunday() &&
      !!this.selectedRoom() &&
      !this.hasConflict() &&
      !this.exceedsCapacity() &&
      !this.saving())
  });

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
      if (date) {
        const dateObj = new Date(date);
        const hours = dateObj.getHours();
        const minutes = dateObj.getMinutes();
        this.form.controls.date.setValue(format(date, 'yyyy-MM-dd'));
        this.form.controls.startTime.setValue(`${hours}:${minutes}`);
        this.form.controls.endTime.setValue(`${hours+1}:${minutes}`);
      }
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
    console.log(this.form);
    console.log({
      valid: this.form.valid,
      validRange: this.isValidRange(),
      isSunday: !this.isSunday(),
      selectedRoom: !!this.selectedRoom(),
      hasConflict: !this.hasConflict(),
      exceedsCapacity: !this.exceedsCapacity(),
      saving: !this.saving()
    });
    if (
      !(
        this.form.valid &&
        this.isValidRange() &&
        !this.isSunday() &&
        !!this.selectedRoom() &&
        !this.hasConflict() &&
        !this.exceedsCapacity() &&
        !this.saving()
      )
    ) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const created = await this.store.createReservation({
      meetingRoomId: value.roomId,
      title: value.title.trim(),
      description: value.description.trim() || null,
      startDate: this.start().toISOString(),
      endDate: this.end().toISOString(),
      reservedByUserId: this.authStore.user()?.id ?? '',
      attendeesCount: value.attendeesCount,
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
