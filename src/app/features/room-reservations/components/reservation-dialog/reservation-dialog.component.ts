import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, model } from '@angular/core';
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
import { ToastService } from '../../../../core/services/toast.service';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { AvailableSlot, Reservation, ReservationAssistantRequest, ResourceKind } from '../../models/room-reservations.model';
import { RoomReservationsService } from '../../services/room-reservations.service';
import { MultimediaKiosksService } from '../../services/multimedia-kiosks.service';
import { RoomReservationsStore } from '../../stores/room-reservations.store';
import { MultimediaKiosksStore } from '../../stores/multimedia-kiosks.store';
import { colorForIndex, colorForRoom, combineDateTime, formatRange, formatSlotDate, nextBusinessDate, reservationsOverlap } from '../../utils/room-reservations.utils';

interface ResourceOption {
  id: string;
  name: string;
  color: string;
  description: string | null;
  location: string;
  capacity: number | null;
}

@Component({
  selector: 'app-reservation-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reservation-dialog.component.html',
  imports: [ReactiveFormsModule, PIcon, ButtonDirective, DatePickerModule, InputNumberModule, InputText, MultiSelectModule, SelectModule, TextareaModule, FormDialogComponent],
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
  private readonly toast = inject(ToastService);

  readonly visible = model(false);
  readonly preselectedDate = input<Date | null>(null);
  readonly reservation = input<Reservation | null>(null);
  readonly resourceKind = input<ResourceKind>('room');
  private wasVisible = false;

  readonly minDate = startOfToday();
  readonly disabledDays = [0];
  readonly firstDayOfWeek = 1;
  readonly minTime = this.timeAt(8, 0);
  readonly maxStartTime = this.timeAt(18, 30);
  readonly maxTime = this.timeAt(19, 0);

  readonly form = this.fb.group({
    resourceId: this.fb.control('', { validators: [Validators.required] }),
    title: this.fb.control('', { validators: [Validators.required, Validators.maxLength(200)] }),
    location: this.fb.control('', { validators: [Validators.required] }),
    date: this.fb.control('', { validators: [Validators.required] }),
    startTime: this.fb.control('09:00', { validators: [Validators.required] }),
    endTime: this.fb.control('10:00', { validators: [Validators.required] }),
    attendeesCount: this.fb.control(1, { validators: [Validators.required, Validators.min(1)] }),
    assistantIds: this.fb.control<string[]>([]),
    description: this.fb.control('', { validators: [Validators.maxLength(500)] }),
  });

  protected readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly isKiosk = computed(() => this.resourceKind() === 'kiosk');
  protected readonly isEdit = computed(() => !!this.reservation());
  protected readonly saving = computed(() => (this.isKiosk() ? this.kioskStore.saving() : this.roomStore.saving()));
  protected readonly titleMaxLength = computed(() => (this.isKiosk() ? 200 : 120));
  protected readonly dialogHeader = computed(() => (this.isEdit() ? 'Editar reservación' : this.isKiosk() ? 'Nueva reservación de kiosco' : 'Nueva reservación de sala'));

  protected readonly employees = toSignal(
    toObservable(computed(() => this.visible() && this.authStore.isAuthenticated())).pipe(
      distinctUntilChanged(),
      switchMap((ready) => (ready ? this.employeeService.getActive().pipe(catchError(() => of<Employee[]>([]))) : of<Employee[]>([]))),
    ),
    { initialValue: [] as Employee[] },
  );
  protected readonly employeeOptions = computed(() => this.employees().map((e) => ({ label: this.employeeName(e), value: e.id })));

  protected readonly resourceOptions = computed<ResourceOption[]>(() => {
    if (this.isKiosk()) {
      return this.kioskStore.reservableKiosks().map((k) => ({ id: k.id, name: k.name, color: k.color, description: k.description, location: '', capacity: null }));
    }
    return this.roomStore.reservableRooms().map((r) => ({ id: r.id, name: r.name, color: r.color, description: r.description, location: r.location, capacity: r.capacity }));
  });
  protected readonly resourceSelectOptions = computed(() => this.resourceOptions().map((r) => ({ label: this.isKiosk() ? r.name : `${r.name} · ${r.location}`, value: r.id })));

  protected readonly selectedResource = computed(() => this.resourceOptions().find((r) => r.id === (this.value().resourceId ?? '')) ?? null);
  protected readonly selectedRoom = computed(() => (!this.isKiosk() ? this.roomStore.rooms().find((r) => r.id === (this.value().resourceId ?? '')) ?? null : null));
  protected readonly locationLocked = computed(() => !this.isKiosk() && !!this.selectedResource()?.location);

  protected readonly start = computed(() => combineDateTime(this.value().date ?? '', this.value().startTime ?? ''));
  protected readonly end = computed(() => combineDateTime(this.value().date ?? '', this.value().endTime ?? ''));
  protected readonly isValidRange = computed(() => isBefore(this.start(), this.end()));
  protected readonly isSunday = computed(() => !!this.value().date && getDay(this.start()) === 0);
  protected readonly isWithinBusinessHours = computed(() => {
    const s = this.minutes(this.value().startTime ?? '');
    const e = this.minutes(this.value().endTime ?? '');
    return s >= 8 * 60 && e <= 19 * 60;
  });

  protected readonly availableSlots = toSignal(
    toObservable(computed(() => ({
      kind: this.resourceKind(),
      resourceId: this.value().resourceId ?? '',
      date: this.value().date ?? '',
      enabled: this.visible() && this.authStore.isAuthenticated() && !!this.value().resourceId && !!this.value().date,
    }))).pipe(
      debounceTime(150),
      switchMap(({ kind, resourceId, date, enabled }) => {
        if (!enabled) return of<AvailableSlot[]>([]);
        const req = kind === 'kiosk' ? this.kioskService.getAvailableTimeSlots(resourceId, date) : this.roomService.getAvailableTimeSlots(resourceId, date);
        return req.pipe(catchError(() => of<AvailableSlot[]>([])));
      }),
    ),
    { initialValue: [] as AvailableSlot[] },
  );

  protected readonly hasConflict = computed(() => {
    const resourceId = this.value().resourceId ?? '';
    if (!resourceId || !this.isValidRange()) return false;
    return reservationsOverlap(this.start(), this.end(), this.roomStore.reservations(), resourceId, this.reservation()?.id, this.resourceKind());
  });

  protected readonly exceedsCapacity = computed(() => {
    if (this.isKiosk()) return false;
    const cap = this.selectedRoom()?.capacity;
    if (!cap) return false;
    const attendees = Math.max(1, Number(this.value().attendeesCount ?? 1));
    const named = (this.value().assistantIds ?? []).length;
    return attendees > cap || named > cap;
  });

  protected readonly endMinTime = computed(() => this.timeValue(this.fromMinutes(this.minutes(this.value().startTime ?? '08:00') + 30)));

  constructor() {
    this.form.controls.startTime.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((time) => {
      const start = this.clampTime(time, 8 * 60, 18 * 60 + 30);
      if (start !== time) this.form.controls.startTime.setValue(start, { emitEvent: false });
      const minEnd = this.fromMinutes(this.minutes(start) + 30);
      if (this.minutes(this.form.controls.endTime.value) < this.minutes(minEnd)) this.form.controls.endTime.setValue(minEnd);
    });
    this.form.controls.endTime.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((time) => {
      const minEnd = this.fromMinutes(this.minutes(this.form.controls.startTime.value) + 30);
      const end = this.clampTime(time, this.minutes(minEnd), 19 * 60);
      if (end !== time) this.form.controls.endTime.setValue(end, { emitEvent: false });
    });

    effect(() => {
      const isOpen = this.visible();
      if (isOpen && !this.wasVisible) {
        const max = this.titleMaxLength();
        this.form.controls.title.setValidators([Validators.required, Validators.maxLength(max)]);
        this.form.controls.title.updateValueAndValidity({ emitEvent: false });
        this.resetForOpen();
      }
      this.wasVisible = isOpen;
    });
  }

  protected onResourceChange(resourceId: string | null): void {
    const resource = this.resourceOptions().find((r) => r.id === (resourceId ?? '')) ?? null;
    if (this.isKiosk()) {
      this.form.controls.location.setValue(this.form.controls.location.value || '');
      return;
    }
    this.form.controls.location.setValue(resource?.location ?? '');
  }

  protected selectSlot(slot: AvailableSlot): void {
    this.form.patchValue({ date: format(slot.start, 'yyyy-MM-dd'), startTime: format(slot.start, 'HH:mm'), endTime: format(slot.end, 'HH:mm') });
  }

  protected formatSlotDate(value: Date): string { return formatSlotDate(value); }
  protected formatRange(start: Date, end: Date): string { return formatRange(start, end); }
  protected time(value: Date): string { return format(value, 'HH:mm'); }
  protected timeDate(value: Date): string { return format(value, 'yyyy-MM-dd'); }

  protected resourceDotColor(resourceId: string, color: string, index = 0): string {
    if (color) return this.hexColor(color, '#f33a20');
    if (this.isKiosk()) return colorForIndex(index).primary;
    return colorForRoom(this.roomStore.rooms(), resourceId).primary;
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    const reason = this.blockReason();
    if (reason) { this.toast.error(reason); return; }

    const v = this.form.getRawValue();
    const reservation = this.reservation();
    const assistants = this.buildAssistants();
    const base = {
      title: v.title.trim(),
      location: v.location.trim(),
      description: v.description.trim() || null,
      startDate: this.start().toISOString(),
      endDate: this.end().toISOString(),
      attendeesCount: Math.max(1, Math.floor(Number(v.attendeesCount) || 1)),
    };

    let ok = false;
    if (reservation) {
      ok = this.isKiosk()
        ? await this.kioskStore.updateReservation(reservation.id, base)
        : await this.roomStore.updateReservation(reservation.id, { ...base, assistants });
    } else if (this.isKiosk()) {
      ok = await this.kioskStore.createReservation({ ...base, multimediaKioskId: v.resourceId, reservedByUserId: this.authStore.user()?.id ?? '', assistants });
    } else {
      ok = await this.roomStore.createReservation({ ...base, meetingRoomId: v.resourceId, reservedByUserId: this.authStore.user()?.id ?? '', assistants });
    }

    if (!ok) return;
    if (this.isKiosk()) await this.roomStore.loadReservations();
    this.visible.set(false);
  }

  private blockReason(): string | null {
    if (this.saving()) return null;
    if (!this.form.controls.resourceId.value) return this.isKiosk() ? 'Selecciona un kiosco' : 'Selecciona una sala';
    if (this.form.controls.title.invalid) return 'Ingresa un título válido';
    if (this.form.controls.location.invalid) return 'Ingresa la ubicación';
    if (!this.form.controls.date.value) return 'Selecciona una fecha';
    if (!this.isValidRange()) return 'La hora final debe ser posterior a la inicial';
    if (this.isSunday()) return 'Selecciona una fecha de lunes a sábado';
    if (!this.isWithinBusinessHours()) return 'El horario debe estar entre 08:00 y 19:00';
    if (this.hasConflict()) return this.isKiosk() ? 'El kiosco ya está ocupado en ese horario' : 'La sala ya está ocupada en ese horario';
    if (this.exceedsCapacity()) return 'La cantidad de asistentes excede la capacidad de la sala';
    if (this.form.invalid) return 'Completa los campos requeridos';
    return null;
  }

  private resetForOpen(): void {
    const reservation = this.reservation();
    if (reservation) {
      const resourceId = reservation.meetingRoomId ?? reservation.multimediaKioskId ?? '';
      this.form.reset({
        resourceId,
        title: reservation.title,
        location: reservation.location,
        date: format(reservation.startDate, 'yyyy-MM-dd'),
        startTime: format(reservation.startDate, 'HH:mm'),
        endTime: format(reservation.endDate, 'HH:mm'),
        attendeesCount: reservation.attendeesCount > 0 ? reservation.attendeesCount : 1,
        assistantIds: reservation.assistants.map((a) => a.idEmployee),
        description: reservation.description ?? '',
      });
      // ensure room location is sourced from room when available
      if (!this.isKiosk()) {
        const room = this.roomStore.rooms().find((r) => r.id === resourceId);
        if (room?.location) this.form.controls.location.setValue(room.location);
      }
      return;
    }

    const date = this.preselectedDate() ?? nextBusinessDate(new Date());
    const hours = this.preselectedDate() ? Math.min(Math.max(date.getHours(), 8), 18) : 9;
    const minutes = this.preselectedDate() ? date.getMinutes() : 0;
    this.form.reset({
      resourceId: '',
      title: '',
      location: '',
      date: format(date, 'yyyy-MM-dd'),
      startTime: this.pad(hours, minutes),
      endTime: this.pad(hours + 1, minutes),
      attendeesCount: 1,
      assistantIds: [],
      description: '',
    });
  }

  private buildAssistants(): ReservationAssistantRequest[] {
    return Array.from(new Set(this.form.controls.assistantIds.value ?? [])).map((idEmployee) => ({ idEmployee, isRequired: true }));
  }

  private minutes(value: string): number {
    const [h, m] = (value || '0:0').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }
  private fromMinutes(value: number): string {
    const m = Math.min(Math.max(value, 0), 23 * 60 + 59);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  }
  private clampTime(value: string, min: number, max: number): string { return this.fromMinutes(Math.min(Math.max(this.minutes(value), min), max)); }
  private pad(h: number, m: number): string { return `${String(Math.min(h, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
  private timeAt(hour: number, minute: number): Date { const d = new Date(); d.setHours(hour, minute, 0, 0); return d; }
  private timeValue(value: string): Date { const [h, m] = value.split(':').map(Number); return this.timeAt(h ?? 8, m ?? 0); }
  private hexColor(value: string, fallback: string): string { const n = value?.trim(); return /^#[0-9a-fA-F]{6}$/.test(n) ? n : fallback; }
  private employeeName(e: Employee): string { return [e.firstName, e.paternalSurname, e.maternalSurname].filter(Boolean).join(' '); }
}
