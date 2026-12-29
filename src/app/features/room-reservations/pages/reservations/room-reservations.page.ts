import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  CalendarDatePipe,
  CalendarDayViewComponent,
  CalendarMonthViewComponent,
  CalendarWeekViewComponent,
  DateAdapter,
  provideCalendar,
} from 'angular-calendar';
import { adapterFactory } from 'angular-calendar/date-adapters/date-fns';
import { endOfMonth, startOfMonth } from 'date-fns';
import { PIcon } from '@primeicons/angular/p-icon';
import { ConfirmationService, MenuItem } from 'primeng/api';
import { ButtonDirective } from 'primeng/button';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { ContextMenu, ContextMenuModule } from 'primeng/contextmenu';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { SOLUTION_PERMISSIONS } from '../../../../core/config/solutions.config';
import { HasPermissionDirective } from '../../../../core/directives/has-permission.directive';
import { PermissionsService } from '../../../../core/services/permissions.service';
import { AuthStore } from '../../../auth/stores/auth.store';
import { ReservationDialogComponent } from '../../components/reservation-dialog/reservation-dialog.component';
import { Reservation, ReservationEvent, ReservationStatus, ResourceKind } from '../../models/room-reservations.model';
import { ReservationRangePipe } from '../../pipes/reservation-range.pipe';
import { ReservationStatusColorPipe } from '../../pipes/reservation-status-color.pipe';
import { ReservationStatusLabelPipe } from '../../pipes/reservation-status-label.pipe';
import { MultimediaKiosksStore } from '../../stores/multimedia-kiosks.store';
import { RoomReservationsStore } from '../../stores/room-reservations.store';
import {
  STATUS_DOT_COLORS,
  STATUS_LABELS,
  colorForIndex,
  moveViewDate,
  nextBusinessDate,
  normalizeViewDate,
  roomColorFromHex,
} from '../../utils/room-reservations.utils';

type CalendarMode = 'month' | 'week' | 'day';
type ResourceItem = { id: string; name: string; color: string; kind: ResourceKind };

@Component({
  selector: 'app-room-reservations-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './room-reservations.page.html',
  imports: [
    DatePipe,
    CalendarDatePipe,
    CalendarMonthViewComponent,
    CalendarWeekViewComponent,
    CalendarDayViewComponent,
    PIcon,
    ButtonDirective,
    FormDialogComponent,
    ReservationDialogComponent,
    ReservationRangePipe,
    ReservationStatusLabelPipe,
    ReservationStatusColorPipe,
    ConfirmDialog,
    ContextMenuModule,
    HasPermissionDirective,
  ],
  providers: [ConfirmationService, provideCalendar({ provide: DateAdapter, useFactory: adapterFactory })],
})
export class RoomReservationsPage implements OnInit {
  private readonly permissions = inject(PermissionsService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly roomStore = inject(RoomReservationsStore);
  private readonly kioskStore = inject(MultimediaKiosksStore);
  protected readonly authStore = inject(AuthStore);

  protected readonly view = signal<CalendarMode>('month');
  protected readonly viewDate = signal(startOfMonth(new Date()));
  protected readonly dialogVisible = signal(false);
  protected readonly dialogDate = signal<Date | null>(null);
  protected readonly dialogKind = signal<ResourceKind>('room');
  protected readonly editingReservation = signal<Reservation | null>(null);
  protected readonly contextMenuDate = signal<Date | null>(null);
  protected readonly detailVisible = signal(false);
  protected readonly selectedReservation = signal<Reservation | null>(null);
  protected readonly hiddenResourceIds = signal<Set<string>>(new Set<string>());
  protected readonly hiddenStatusIds = signal<Set<ReservationStatus>>(new Set<ReservationStatus>());

  protected readonly locale = 'es';
  protected readonly legendStatuses: ReservationStatus[] = [
    ReservationStatus.RESERVED,
    ReservationStatus.IN_PROGRESS,
    ReservationStatus.COMPLETED,
  ];
  protected readonly viewOptions: { label: string; value: CalendarMode }[] = [
    { label: 'Mes', value: 'month' },
    { label: 'Semana', value: 'week' },
    { label: 'Día', value: 'day' },
  ];
  protected readonly weekStartsOn = 1;
  protected readonly excludedDays = [0];
  protected readonly weekendDays = [0];
  protected readonly daysInWeek = 6;
  protected readonly dayStartHour = 8;
  protected readonly dayEndHour = 19;
  protected readonly hourSegments = 2;
  protected readonly hourSegmentHeight = 30;
  protected readonly createPermission = SOLUTION_PERMISSIONS.salas.crear;
  protected readonly ReservationStatus = ReservationStatus;

  protected readonly contextMenuItems: MenuItem[] = [
    { label: 'Reservar sala este día', command: () => this.openCreateFromContext('room') },
    { label: 'Reservar kiosco este día', command: () => this.openCreateFromContext('kiosk') },
  ];

  protected readonly rooms = computed(() => this.roomStore.rooms());
  protected readonly kiosks = computed(() => this.kioskStore.kiosks());
  protected readonly resources = computed<ResourceItem[]>(() => [
    ...this.rooms().map((room) => ({ id: room.id, name: room.name, color: room.color, kind: 'room' as const })),
    ...this.kiosks().map((kiosk) => ({ id: kiosk.id, name: kiosk.name, color: kiosk.color, kind: 'kiosk' as const })),
  ]);

  protected readonly loadingRooms = computed(() => this.roomStore.loading());
  protected readonly loadingKiosks = computed(() => this.kioskStore.loading());

  protected readonly roomsLegend = computed(() => this.toLegendItems(this.resources().filter((item) => item.kind === 'room'), 0));
  protected readonly kiosksLegend = computed(() => this.toLegendItems(this.resources().filter((item) => item.kind === 'kiosk'), this.rooms().length));

  protected readonly visibleReservations = computed(() => {
    const hiddenResources = this.hiddenResourceIds();
    const hiddenStatuses = this.hiddenStatusIds();
    return this.roomStore.reservations().filter((reservation) => {
      if (reservation.status === ReservationStatus.CANCELLED) return false;
      const resourceId = this.resourceId(reservation);
      return !!resourceId && !hiddenResources.has(resourceId) && !hiddenStatuses.has(reservation.status);
    });
  });

  protected readonly allResourcesVisible = computed(() =>
    this.resources().every((resource) => !this.hiddenResourceIds().has(resource.id)),
  );

  protected readonly allStatusesVisible = computed(() => this.hiddenStatusIds().size === 0);

  protected readonly statusesWithState = computed(() =>
    this.legendStatuses.map((status) => ({
      status,
      label: STATUS_LABELS[status],
      color: STATUS_DOT_COLORS[status],
      visible: !this.hiddenStatusIds().has(status),
    })),
  );

  protected readonly events = computed<ReservationEvent[]>(() =>
    this.visibleReservations().map((reservation) => {
      const kind = this.resourceKind(reservation);
      const resource = this.resources().find((item) => item.id === this.resourceId(reservation)) ?? null;
      const resourceIndex = this.resources().findIndex((item) => item.id === this.resourceId(reservation));
      const hexColor = reservation.meetingRoomColor || reservation.multimediaKioskColor || resource?.color || '';
      const color = roomColorFromHex(hexColor, resourceIndex < 0 ? 0 : resourceIndex);
      const name =
        reservation.meetingRoomName ||
        reservation.multimediaKioskName ||
        resource?.name ||
        (kind === 'kiosk' ? 'Kiosco sin asignar' : 'Sala sin asignar');

      return {
        id: reservation.id,
        title: reservation.title,
        start: reservation.startDate,
        end: reservation.endDate,
        color: { primary: color.soft, secondary: color.soft, secondaryText: color.text },
        cssClass: `rr-status-${reservation.status.toLowerCase()}`,
        meta: {
          reservation,
          resource: this.resourceEntity(reservation),
          roomName: name,
          resourceKind: kind,
          color,
          time: '',
        },
      };
    }),
  );

  ngOnInit(): void {
    void this.refresh();
  }

  changeView(view: CalendarMode): void {
    this.view.set(view);
    this.viewDate.set(normalizeViewDate(new Date(), view));
    this.syncReservationRange();
  }

  move(direction: -1 | 1): void {
    this.viewDate.set(moveViewDate(this.viewDate(), this.view(), direction));
    this.syncReservationRange();
  }

  today(): void {
    this.viewDate.set(normalizeViewDate(new Date(), this.view()));
    this.syncReservationRange();
  }

  async refresh(): Promise<void> {
    this.syncReservationRange();
    await Promise.all([this.roomStore.loadRooms(), this.kioskStore.loadKiosks()]);
  }

  askCancelReservation(): void {
    const reservation = this.selectedReservation();
    if (!reservation || reservation.status !== ReservationStatus.RESERVED) return;

    this.confirmationService.confirm({
      header: 'Cancelar reservación',
      message: '¿Estás seguro de que deseas cancelar esta reservación?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, cancelar',
      rejectLabel: 'Volver',
      accept: () => {
        void this.cancelReservation(reservation);
      },
    });
  }

  private async cancelReservation(reservation: Reservation): Promise<void> {
    const isKiosk = this.resourceKind(reservation) === 'kiosk';
    const ok = isKiosk
      ? await this.kioskStore.cancelReservation(reservation.id)
      : await this.roomStore.cancelReservation(reservation.id);
    if (!ok) return;

    if (isKiosk) await this.roomStore.loadReservations();
    this.detailVisible.set(false);
  }

  private syncReservationRange(): void {
    const startDate = startOfMonth(this.viewDate());
    const endDate = endOfMonth(this.viewDate());
    this.roomStore.setReservationRange(startDate, endDate);
  }

  toggleResource(resourceId: string): void {
    this.hiddenResourceIds.update((current) => {
      const next = new Set(current);
      if (next.has(resourceId)) next.delete(resourceId);
      else next.add(resourceId);
      return next;
    });
  }

  setAllResources(visible: boolean): void {
    this.hiddenResourceIds.set(visible ? new Set<string>() : new Set(this.resources().map((resource) => resource.id)));
  }

  toggleStatus(status: ReservationStatus): void {
    this.hiddenStatusIds.update((current) => {
      const next = new Set(current);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }

  setAllStatuses(visible: boolean): void {
    this.hiddenStatusIds.set(visible ? new Set<ReservationStatus>() : new Set(this.legendStatuses));
  }

  openCreate(kind: ResourceKind, date?: Date): void {
    if (!this.canCreateReservation()) return;
    this.editingReservation.set(null);
    this.dialogKind.set(kind);
    this.dialogDate.set(date ?? nextBusinessDate(new Date()));
    this.dialogVisible.set(true);
  }

  openEdit(): void {
    const reservation = this.selectedReservation();
    if (!reservation || !this.canCreateReservation()) return;
    this.detailVisible.set(false);
    this.editingReservation.set(reservation);
    this.dialogKind.set(this.resourceKind(reservation));
    this.dialogDate.set(reservation.startDate);
    this.dialogVisible.set(true);
  }

  onDayClicked(day: { date: Date }): void {
    this.view.set('day');
    this.viewDate.set(normalizeViewDate(day.date, 'day'));
  }

  onMonthCellContextMenu(event: MouseEvent, date: Date, menu: ContextMenu): void {
    if (!this.canCreateReservation()) return;
    this.contextMenuDate.set(date);
    menu.show(event);
  }

  onHourSegmentClicked(event: { date: Date }): void {
    this.openCreate('room', event.date);
  }

  openEvent(event: ReservationEvent, sourceEvent?: Event): void {
    sourceEvent?.stopPropagation();
    this.selectedReservation.set(event.meta.reservation);
    this.detailVisible.set(true);
  }

  resourceName(reservation: Reservation): string {
    return reservation.meetingRoomName || reservation.multimediaKioskName || 'Recurso sin asignar';
  }

  canCreateReservation(): boolean {
    return this.permissions.hasPermission(this.createPermission);
  }

  canEditSelected(reservation: Reservation | null): boolean {
    if (!reservation || reservation.status !== ReservationStatus.RESERVED) return false;
    return this.isReservationOwner(reservation);
  }

  isReservationOwner(reservation: Reservation | null): boolean {
    const currentUserId = this.authStore.user()?.id;
    return !!reservation && !!currentUserId && reservation.reservedByUserId === currentUserId;
  }

  private openCreateFromContext(kind: ResourceKind): void {
    const date = this.contextMenuDate();
    if (date) this.openCreate(kind, date);
  }

  private toLegendItems(items: ResourceItem[], colorOffset: number) {
    return items.map((resource, index) => ({
      resource,
      color: resource.color ? roomColorFromHex(resource.color, colorOffset + index) : colorForIndex(colorOffset + index),
      visible: !this.hiddenResourceIds().has(resource.id),
    }));
  }

  private resourceKind(reservation: Reservation): ResourceKind {
    return reservation.multimediaKioskId ? 'kiosk' : 'room';
  }

  private resourceId(reservation: Reservation): string | null {
    return reservation.meetingRoomId ?? reservation.multimediaKioskId ?? null;
  }

  private resourceEntity(reservation: Reservation) {
    return this.resourceKind(reservation) === 'kiosk'
      ? this.kiosks().find((item) => item.id === reservation.multimediaKioskId) ?? null
      : this.rooms().find((item) => item.id === reservation.meetingRoomId) ?? null;
  }
}
