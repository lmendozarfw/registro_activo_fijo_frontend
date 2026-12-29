import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  model,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { format, getDay, isBefore, startOfToday } from 'date-fns';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonDirective } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { AuthStore } from '../../../auth/stores/auth.store';
import { EmployeeService } from '../../../employees/services/employee.service';
import { Employee } from '../../../employees/models/employee.model';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import {
  AvailableSlot,
  MultimediaKiosk,
  Reservation,
  ReservationAssistantRequest,
  ResourceKind,
} from '../../models/room-reservations.model';
import { RoomReservationsService } from '../../services/room-reservations.service';
import { MultimediaKiosksService } from '../../services/multimedia-kiosks.service';
import { RoomReservationsStore } from '../../stores/room-reservations.store';
import { MultimediaKiosksStore } from '../../stores/multimedia-kiosks.store';
import {
  colorForIndex,
  colorForRoom,
  combineDateTime,
  formatRange,
  formatSlotDate,
  nextBusinessDate,
  reservationsOverlap,
} from '../../utils/room-reservations.utils';

type FormMode = 'date' | 'resource';

interface SelectableResource {
  id: string;
  name: string;
  color: string;
  description: string | null;
  location?: string;
  capacity?: number;
}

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
    MultiSelectModule,
    SelectModule,
    TextareaModule,
    FormDialogComponent,
  ],
})
export class ReservationDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly destroyRef = inject(DestroyRef);
  private readonly roomStore = inject(RoomReservationsStore);
  private readonly kioskStore = inject(MultimediaKiosksStore);
  private readonly roomService = inject(RoomReservationsService);
  private readonly kioskService = inject(MultimediaKiosksService);
  private readonly employeeService = inject(EmployeeService);
  private readonly authStore = inject(AuthStore);

  readonly visible = model(false);
  readonly preselectedDate = input<Date | null>(null);
  readonly reservation = input<Reservation | null>(null);
  readonly resourceKind = input<ResourceKind>('room');
  readonly minDate = startOfToday();
  readonly disabledDays = [0];
  readonly firstDayOfWeek = 1;
  readonly minTime = this.buildTime(8, 0);
  readonly maxStartTime = this.buildTime(18, 30);
  readonly maxTime = this.buildTime(19, 0);

  readonly form = this.fb.group({
    mode: this.fb.control<FormMode>('date'),
    date: this.fb.control(format(nextBusinessDate(new Date()), 'yyyy-MM-dd'), {
      validators: [Validators.required],
    }),
    startTime: this.fb.control('09:00', { validators: [Validators.required] }),
    endTime: this.fb.control('10:00', { validators: [Validators.required] }),
    resourceId: this.fb.control('', { validators: [Validators.required] }),
    title: this.fb.control('', {
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    location: this.fb.control('', {validators: [Validators.required]}),
    description: this.fb.control('', { validators: [Validators.maxLength(500)] }),
    attendeesCount: this.fb.control(1, { validators: [Validators.required, Validators.min(1)] }),
    assistantIds: this.fb.control<string[]>([]),
  });

  protected readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  protected readonly saving = computed(() =>
    this.isKiosk() ? this.kioskStore.saving() : this.roomStore.saving(),
  );
  protected readonly isKiosk = computed(() => this.resourceKind() === 'kiosk');
  protected readonly isEdit = computed(() => !!this.reservation());
  protected readonly titleMaxLength = computed(() => (this.isKiosk() ? 200 : 120));
  protected readonly dialogHeader = computed(() =>
    this.isEdit() ? 'Editar reservación' : 'Nueva reservación',
  );

  protected readonly employees = toSignal(
    toObservable(computed(() => this.visible() && this.authStore.isAuthenticated())).pipe(
      distinctUntilChanged(),
      switchMap((shouldLoad) =>
        shouldLoad
          ? this.employeeService.getActive().pipe(catchError(() => of<Employee[]>([])))
          : of<Employee[]>([]),
      ),
    ),
    { initialValue: [] as Employee[] },
  );

  protected readonly employeeOptions = computed(() =>
    this.employees().map((employee) => ({
      label: this.employeeName(employee),
      value: employee.id,
    })),
  );

  protected readonly resourceOptions = computed(() => {
    const items = this.isKiosk()
      ? this.kioskStore.reservableKiosks().map((kiosk) => ({ label: kiosk.name, value: kiosk.id }))
      : this.roomStore.reservableRooms().map((room) => ({
          label: `${room.name} · ${room.location}`,
          value: room.id,
        }));
    return items;
  });

  protected readonly start = computed(() => {
    const value = this.value();
    return combineDateTime(value.date ?? '', value.startTime ?? '');
  });

  protected readonly end = computed(() => {
    const value = this.value();
    return combineDateTime(value.date ?? '', value.endTime ?? '');
  });

  protected readonly isValidRange = computed(() => isBefore(this.start(), this.end()));

  protected readonly isSunday = computed(() => getDay(this.start()) === 0);

  protected readonly isWithinBusinessHours = computed(() => {
    const start = this.toMinutes(this.value().startTime ?? '');
    const end = this.toMinutes(this.value().endTime ?? '');
    return start >= 8 * 60 && end <= 19 * 60;
  });

  private readonly availableItems = toSignal(
    toObservable(
      computed(() => ({
        kind: this.resourceKind(),
        start: this.start(),
        end: this.end(),
        enabled:
          this.visible() &&
          this.authStore.isAuthenticated() &&
          this.isValidRange() &&
          !this.isSunday(),
      })),
    ).pipe(
      debounceTime(200),
      switchMap(({ kind, start, end, enabled }) => {
        if (!enabled) return of<SelectableResource[]>([]);
        if (kind === 'kiosk') {
          return this.kioskService.getAvailableKiosks(start, end).pipe(
            map((items) => items.map((kiosk) => this.toSelectableKiosk(kiosk))),
            catchError(() => of<SelectableResource[]>([])),
          );
        }
        return this.roomService.getAvailableRooms(start, end).pipe(
          map((items) =>
            items.map((room) => ({
              id: room.id,
              name: room.name,
              color: room.color,
              description: room.description,
              location: room.location,
              capacity: room.capacity,
            })),
          ),
          catchError(() => of<SelectableResource[]>([])),
        );
      }),
    ),
    { initialValue: [] as SelectableResource[] },
  );

  protected readonly availableResourceOptions = computed(() => {
    const items = this.availableItems();
    const selected = this.selectedResourceCard();
    if (!selected || items.some((item) => item.id === selected.id)) return items;
    return [selected, ...items];
  });

  protected readonly availableSlots = toSignal(
    toObservable(
      computed(() => ({
        kind: this.resourceKind(),
        resourceId: this.value().resourceId ?? '',
        date: this.value().date ?? '',
        enabled:
          this.visible() &&
          this.authStore.isAuthenticated() &&
          this.value().mode === 'resource' &&
          !!this.value().resourceId &&
          !!this.value().date,
      })),
    ).pipe(
      debounceTime(150),
      switchMap(({ kind, resourceId, date, enabled }) => {
        if (!enabled) return of<AvailableSlot[]>([]);
        const request = kind === 'kiosk'
          ? this.kioskService.getAvailableTimeSlots(resourceId, date)
          : this.roomService.getAvailableTimeSlots(resourceId, date);
        return request.pipe(catchError(() => of<AvailableSlot[]>([])));
      }),
    ),
    { initialValue: [] as AvailableSlot[] },
  );

  protected readonly selectedResourceCard = computed<SelectableResource | null>(() => {
    const resourceId = this.value().resourceId;
    if (!resourceId) return null;

    if (this.isKiosk()) {
      const kiosk = this.kioskStore.kiosks().find((item) => item.id === resourceId);
      return kiosk ? this.toSelectableKiosk(kiosk) : null;
    }

    const room = this.roomStore.rooms().find((item) => item.id === resourceId);
    return room
      ? {
          id: room.id,
          name: room.name,
          color: room.color,
          description: room.description,
          location: room.location,
          capacity: room.capacity,
        }
      : null;
  });

  protected readonly selectedRoom = computed(() =>
    this.isKiosk()
      ? null
      : this.roomStore.rooms().find((room) => room.id === this.value().resourceId) ?? null,
  );

  protected readonly selectedColor = computed(() => {
    const card = this.selectedResourceCard();
    return card?.color ? this.hexColor(card.color, colorForIndex(0).primary) : colorForIndex(0).primary;
  });

  protected readonly hasConflict = computed(() => {
    const resourceId = this.value().resourceId;
    if (!resourceId || !this.isValidRange()) return false;
    return reservationsOverlap(
      this.start(),
      this.end(),
      this.roomStore.reservations(),
      resourceId,
      this.reservation()?.id,
      this.resourceKind(),
    );
  });

  protected readonly attendeesCount = computed(() => {
    const count = Number(this.value().attendeesCount ?? 1);
    return Number.isFinite(count) && count > 0 ? count : 1;
  });

  protected readonly selectedAssistantsCount = computed(
    () => (this.value().assistantIds ?? []).length,
  );

  protected readonly exceedsCapacity = computed(() => {
    if (this.isKiosk()) return false;
    const room = this.selectedRoom();
    if (!room) return false;
    return this.attendeesCount() > room.capacity || this.selectedAssistantsCount() > room.capacity;
  });

  protected readonly canSubmit = computed(() => {
    return (
      this.form.valid &&
      this.isValidRange() &&
      !this.isSunday() &&
      this.isWithinBusinessHours() &&
      !!this.selectedResourceCard() &&
      !this.hasConflict() &&
      !this.exceedsCapacity() &&
      !this.saving()
    );
  });

  constructor() {
    this.form.controls.startTime.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((time) => {
        const nextStart = this.clampTime(time, 8 * 60, 18 * 60 + 30);
        if (nextStart !== time) this.form.controls.startTime.setValue(nextStart, { emitEvent: false });

        const end = this.form.controls.endTime.value;
        const minEnd = this.fromMinutes(this.toMinutes(nextStart) + 30);
        if (this.toMinutes(end) < this.toMinutes(minEnd)) {
          this.form.controls.endTime.setValue(minEnd);
        }
      });

    this.form.controls.endTime.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((time) => {
        const start = this.form.controls.startTime.value;
        const minEnd = this.fromMinutes(this.toMinutes(start) + 30);
        const nextEnd = this.clampTime(time, this.toMinutes(minEnd), 19 * 60);
        if (nextEnd !== time) this.form.controls.endTime.setValue(nextEnd, { emitEvent: false });
      });

    effect(() => {
      if (!this.visible()) return;
      const maxTitle = this.titleMaxLength();
      this.form.controls.title.setValidators([Validators.required, Validators.maxLength(maxTitle)]);
      this.form.controls.title.updateValueAndValidity({ emitEvent: false });

      const reservation = this.reservation();
      if (reservation) {
        this.form.reset({
          mode: 'resource',
          date: format(reservation.startDate, 'yyyy-MM-dd'),
          startTime: format(reservation.startDate, 'HH:mm'),
          endTime: format(reservation.endDate, 'HH:mm'),
          resourceId: reservation.meetingRoomId ?? reservation.multimediaKioskId ?? '',
          title: reservation.title,
          location: reservation.location,
          description: reservation.description ?? '',
          attendeesCount: reservation.attendeesCount > 0 ? reservation.attendeesCount : 1,
          assistantIds: reservation.assistants.map((a) => a.idEmployee),
        });
        return;
      }

      const date = this.preselectedDate() ?? nextBusinessDate(new Date());
      const dateObj = new Date(date);
      const rawHours = this.preselectedDate() ? dateObj.getHours() : 9;
      const minutes = this.preselectedDate() ? dateObj.getMinutes() : 0;
      const hours = Math.min(Math.max(rawHours, 8), 18);
      this.form.reset({
        mode: 'date',
        date: format(date, 'yyyy-MM-dd'),
        startTime: this.padTime(hours, minutes),
        endTime: this.padTime(hours + 1, minutes),
        resourceId: '',
        title: '',
        location: '',
        description: '',
        attendeesCount: 1,
        assistantIds: [],
      });
      this.form.controls.location.enable();
    });
  }

  protected setMode(mode: FormMode): void {
    if (this.isEdit()) return;
    this.form.controls.mode.setValue(mode);
  }

  protected selectResource(resourceId: string, data: any): void {
    if (this.isEdit()) return;
    this.form.controls.resourceId.setValue(resourceId);
    console.log({data});
    if (data.hasOwnProperty('location')) {
      this.form.controls.location.setValue(data['location']);
      this.form.controls.location.disable();
    }
  }

  protected autoSelectLocation() {
    if (this.isKiosk()) return;
    const resourceId = this.form.controls.resourceId.value;
    if (!resourceId) return;
    const room = this.roomStore.reservableRooms().find(rr => rr.id === resourceId);
    if (!room) return;
    if (room.location) {
      this.form.controls.location.setValue(room.location);
      this.form.controls.location.disable();
    }
    console.log({resourceId});
  }

  protected selectSlot(slot: { start: Date; end: Date }): void {
    this.form.patchValue({
      date: format(slot.start, 'yyyy-MM-dd'),
      startTime: format(slot.start, 'HH:mm'),
      endTime: format(slot.end, 'HH:mm'),
    });
  }

  protected resourceDotColor(resourceId: string, color: string, index = 0): string {
    if (color) return this.hexColor(color, '#f33a20');
    if (this.isKiosk()) return colorForIndex(index).primary;
    return colorForRoom(this.roomStore.rooms(), resourceId).primary;
  }

  protected formatSlotDate(value: Date): string {
    return formatSlotDate(value);
  }

  protected formatRange(start: Date, end: Date): string {
    return formatRange(start, end);
  }

  protected time(value: Date): string {
    return format(value, 'HH:mm');
  }

  protected timeDate(value: Date): string {
    return format(value, 'yyyy-MM-dd');
  }

  protected async submit(): Promise<void> {
    if (!this.canSubmit()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    console.log({value});
    const reservation = this.reservation();
    const assistants = this.buildAssistants();
    const payloadBase = {
      title: value.title.trim(),
      location: value.location.trim(),
      description: value.description.trim() || null,
      startDate: this.start().toISOString(),
      endDate: this.end().toISOString(),
      attendeesCount: Math.max(1, Math.floor(value.attendeesCount || 1)),
    };

    let ok: boolean;
    if (reservation) {
      ok = this.isKiosk()
        ? await this.kioskStore.updateReservation(reservation.id, payloadBase)
        : await this.roomStore.updateReservation(reservation.id, { ...payloadBase, assistants });
    } else if (this.isKiosk()) {
      ok = await this.kioskStore.createReservation({
        ...payloadBase,
        multimediaKioskId: value.resourceId,
        reservedByUserId: this.authStore.user()?.id ?? '',
        assistants,
      });
    } else {
      ok = await this.roomStore.createReservation({
        ...payloadBase,
        meetingRoomId: value.resourceId,
        reservedByUserId: this.authStore.user()?.id ?? '',
        assistants,
      });
    }

    if (!ok) return;
    if (this.isKiosk()) await this.roomStore.loadReservations();
    this.visible.set(false);
    if (!reservation) this.resetForm();
  }

  private buildAssistants(): ReservationAssistantRequest[] {
    const uniqueIds = Array.from(new Set(this.form.controls.assistantIds.value ?? []));
    return uniqueIds.map((idEmployee) => ({ idEmployee, isRequired: true }));
  }

  private resetForm(): void {
    const date = nextBusinessDate(new Date());
    this.form.reset({
      mode: 'date',
      date: format(date, 'yyyy-MM-dd'),
      startTime: '09:00',
      endTime: '10:00',
      resourceId: '',
      title: '',
      location: '',
      description: '',
      attendeesCount: 1,
      assistantIds: [],
    });
    this.form.controls.location.enable();
  }

  protected readonly endMinTime = computed(() => {
    const minEnd = this.fromMinutes(this.toMinutes(this.value().startTime ?? '08:00') + 30);
    return this.buildTimeValue(minEnd);
  });

  private toSelectableKiosk(kiosk: MultimediaKiosk): SelectableResource {
    return {
      id: kiosk.id,
      name: kiosk.name,
      color: kiosk.color,
      description: kiosk.description,
    };
  }

  private hexColor(value: string, fallback: string): string {
    const normalized = value?.trim();
    return /^#[0-9a-fA-F]{6}$/.test(normalized) ? normalized : fallback;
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

  private clampTime(value: string, min: number, max: number): string {
    const minutes = this.toMinutes(value);
    const clamped = Math.min(Math.max(minutes, min), max);
    return this.fromMinutes(clamped);
  }

  private buildTime(hour: number, minute: number): Date {
    const date = new Date();
    date.setHours(hour, minute, 0, 0);
    return date;
  }

  private buildTimeValue(value: string): Date {
    const [hour, minute] = value.split(':').map(Number);
    return this.buildTime(hour ?? 8, minute ?? 0);
  }

  private employeeName(employee: Employee): string {
    return [employee.firstName, employee.paternalSurname, employee.maternalSurname]
      .filter(Boolean)
      .join(' ');
  }
}
