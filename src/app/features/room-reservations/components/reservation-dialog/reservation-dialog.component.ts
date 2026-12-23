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
import { InputText } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { AuthStore } from '../../../auth/stores/auth.store';
import { EmployeeService } from '../../../employees/services/employee.service';
import { Employee } from '../../../employees/models/employee.model';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { AvailableSlot, MeetingRoom, Reservation, ReservationAssistantRequest } from '../../models/room-reservations.model';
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
    InputText,
    MultiSelectModule,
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
  private readonly employeeService = inject(EmployeeService);
  private readonly authStore = inject(AuthStore);

  readonly visible = model(false);
  readonly preselectedDate = input<Date | null>(null);
  readonly reservation = input<Reservation | null>(null);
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
    assistantIds: this.fb.control<string[]>([]),
  });

  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly rooms = this.store.rooms;
  readonly reservableRooms = this.store.reservableRooms;
  readonly saving = this.store.saving;
  readonly isEdit = computed(() => !!this.reservation());
  readonly dialogHeader = computed(() => (this.isEdit() ? 'Editar reservaciǏn' : 'Nueva reservaciǏn'));

  readonly employees = toSignal(this.employeeService.getActive(), { initialValue: [] as Employee[] });
  readonly employeeOptions = computed(() =>
    this.employees().map((employee) => ({
      label: this.employeeName(employee),
      value: employee.id,
    })),
  );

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

  readonly availableRoomOptions = computed(() => {
    const rooms = this.availableRooms();
    const selected = this.selectedRoom();
    if (!selected || rooms.some((room) => room.id === selected.id)) return rooms;
    return [selected, ...rooms];
  });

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
    return reservationsOverlap(
      this.start(),
      this.end(),
      this.store.reservations(),
      room.id,
      this.reservation()?.id,
    );
  });

  readonly attendeesCount = computed(() => (this.value().assistantIds ?? []).length);

  readonly exceedsCapacity = computed(() => {
    const room = this.selectedRoom();
    return !!room && this.attendeesCount() > room.capacity;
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
      const reservation = this.reservation();
      if (reservation) {
        this.form.reset({
          mode: 'date',
          date: format(reservation.startDate, 'yyyy-MM-dd'),
          startTime: format(reservation.startDate, 'HH:mm'),
          endTime: format(reservation.endDate, 'HH:mm'),
          roomId: reservation.meetingRoomId,
          title: reservation.title,
          description: reservation.description ?? '',
          assistantIds: reservation.assistants.map((a) => a.idEmployee),
        });
        return;
      }

      const date = this.preselectedDate() ?? nextBusinessDate(new Date());
      const dateObj = new Date(date);
      const hours = this.preselectedDate() ? dateObj.getHours() : 9;
      const minutes = this.preselectedDate() ? dateObj.getMinutes() : 0;
      this.form.reset({
        mode: 'date',
        date: format(date, 'yyyy-MM-dd'),
        startTime: this.padTime(hours, minutes),
        endTime: this.padTime(hours + 1, minutes),
        roomId: '',
        title: '',
        description: '',
        assistantIds: [],
      });
    });

    effect(() => {
      if (this.value().mode !== 'date') return;
      const roomId = this.value().roomId;
      if (roomId && !this.availableRoomOptions().some((room) => room.id === roomId)) {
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
    const reservation = this.reservation();
    const assistants = this.buildAssistants();
    const payloadBase = {
      title: value.title.trim(),
      description: value.description.trim() || null,
      startDate: this.start().toISOString(),
      endDate: this.end().toISOString(),
      attendeesCount: assistants.length,
      assistants,
    };

    const ok = reservation
      ? await this.store.updateReservation(reservation.id, payloadBase)
      : await this.store.createReservation({
          ...payloadBase,
          meetingRoomId: value.roomId,
          reservedByUserId: this.authStore.user()?.id ?? '',
        });

    if (!ok) return;
    this.visible.set(false);
    if (!reservation) this.resetForm();
  }

  private buildAssistants(): ReservationAssistantRequest[] {
    return (this.form.controls.assistantIds.value ?? []).map((idEmployee) => ({
      idEmployee,
      isRequired: true,
    }));
  }

  private resetForm(): void {
    const date = nextBusinessDate(new Date());
    this.form.reset({
      mode: 'date',
      date: format(date, 'yyyy-MM-dd'),
      startTime: '09:00',
      endTime: '10:00',
      roomId: '',
      title: '',
      description: '',
      assistantIds: [],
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

  private padTime(hour: number, minute: number): string {
    return `${String(Math.min(hour, 23)).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }

  private employeeName(employee: Employee): string {
    return [employee.firstName, employee.paternalSurname, employee.maternalSurname]
      .filter(Boolean)
      .join(' ');
  }
}
