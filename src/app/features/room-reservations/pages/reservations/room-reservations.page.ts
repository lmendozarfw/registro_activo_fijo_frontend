import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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
import { DatePipe } from '@angular/common';
import { PIcon } from '@primeicons/angular/p-icon';
import { ConfirmationService, MenuItem } from 'primeng/api';
import { ButtonDirective } from 'primeng/button';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { ReservationDialogComponent } from '../../components/reservation-dialog/reservation-dialog.component';
import { Reservation, ReservationEvent, ReservationStatus } from '../../models/room-reservations.model';
import { RoomReservationsStore } from '../../stores/room-reservations.store';
import {
  colorForIndex,
  moveViewDate,
  nextBusinessDate,
  normalizeViewDate,
  roomColorFromHex,
  STATUS_LABELS,
} from '../../utils/room-reservations.utils';
import { ReservationRangePipe } from '../../pipes/reservation-range.pipe';
import { ReservationStatusLabelPipe } from '../../pipes/reservation-status-label.pipe';
import { ReservationStatusColorPipe } from '../../pipes/reservation-status-color.pipe';
import { ContextMenu, ContextMenuModule } from 'primeng/contextmenu';
import { HasPermissionDirective } from '../../../../core/directives/has-permission.directive';
import { PermissionService } from '../../../configuration/services/permission.service';
import { PermissionsService } from '../../../../core/services/permissions.service';
import { AuthStore } from '../../../auth/stores/auth.store';

type CalendarMode = 'month' | 'week' | 'day';

const STATUS_DOT_COLORS: Record<ReservationStatus, string> = {
  RESERVED: '#f33a20',
  COMPLETED: '#2563eb',
  CANCELLED: '#ccc'
};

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
    HasPermissionDirective
],
  providers: [
    ConfirmationService,
    provideCalendar({ provide: DateAdapter, useFactory: adapterFactory }),
  ],
})
export class RoomReservationsPage {
  private readonly permissionService = inject(PermissionsService);
  private readonly confirmationService = inject(ConfirmationService);
  protected readonly store = inject(RoomReservationsStore);
  protected readonly authStore = inject(AuthStore);

  protected readonly view = signal<CalendarMode>('month');
  protected readonly viewDate = signal(startOfMonth(new Date()));
  protected readonly dialogVisible = signal(false);
  protected readonly dialogDate = signal<Date | null>(null);
  protected readonly editingReservation = signal<Reservation | null>(null);
  protected readonly contextMenuDate = signal<Date | null>(null);
  protected readonly detailVisible = signal(false);
  protected readonly selectedReservation = signal<Reservation | null>(null);
  protected readonly hiddenRoomIds = signal<Set<string>>(new Set<string>());
  protected readonly hiddenStatusIds = signal<Set<ReservationStatus>>(new Set<ReservationStatus>());

  protected readonly locale = 'es';
  protected readonly legendStatuses: ReservationStatus[] = [
    ReservationStatus.RESERVED,
    ReservationStatus.COMPLETED,
    ReservationStatus.CANCELLED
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

  protected readonly contextMenuItems: MenuItem[] = [
    {
      label: 'Reservar este día',
      icon: 'pi pi-calendar-plus',
      command: () => {
        const date = this.contextMenuDate();
        if (date) this.openCreate(date);
      },
    },
  ];

  protected readonly roomsWithColors = computed(() =>
    this.store.rooms().map((room, index) => ({
      room,
      color: room.color ? roomColorFromHex(room.color, index) : colorForIndex(index),
      visible: !this.hiddenRoomIds().has(room.id),
    })),
  );

  protected readonly visibleReservations = computed(() => {
    const hiddenRooms = this.hiddenRoomIds();
    const hiddenStatuses = this.hiddenStatusIds();
    return this.store
      .reservations()
      .filter((reservation) => !hiddenRooms.has(reservation.meetingRoomId) && !hiddenStatuses.has(reservation.status));
  });

  protected readonly hiddenRoomsCount = computed(() =>
    this.store.rooms().filter((room) => this.hiddenRoomIds().has(room.id)).length,
  );

  protected readonly hiddenStatusCount = computed(() => this.hiddenStatusIds().size);

  protected readonly allRoomsVisible = computed(() => this.hiddenRoomsCount() === 0);
  protected readonly allStatusesVisible = computed(() => this.hiddenStatusCount() === 0);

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
      const rooms = this.store.rooms();
      const room = rooms.find((item) => item.id === reservation.meetingRoomId) ?? null;
      const roomIndex = rooms.findIndex((item) => item.id === reservation.meetingRoomId);
      const color = roomColorFromHex(
        reservation.meetingRoomColor || room?.color || '',
        roomIndex < 0 ? 0 : roomIndex,
      );

      return {
        id: reservation.id,
        title: reservation.title,
        start: reservation.startDate,
        end: reservation.endDate,
        color: {
          primary: color.soft,
          secondary: color.soft,
          secondaryText: color.text,
        },
        cssClass: `rr-status-${reservation.status.toLowerCase()}`,
        meta: {
          reservation,
          room,
          roomName: reservation.meetingRoomName || room?.name || 'Sala sin asignar',
          color,
          time: '',
        },
      };
    }),
  );

  constructor() {
    void this.store.load();
  }

  changeView(view: CalendarMode): void {
    this.view.set(view);
    this.viewDate.set(normalizeViewDate(this.viewDate(), view));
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

  refresh(): void {
    this.syncReservationRange();
    void this.store.loadRooms();
  }

  askCancelReservation(): void {
    const reservation = this.selectedReservation();
    if (!reservation) return;

    this.confirmationService.confirm({
      header: 'Cancelar reservación',
      message: '¿Estás seguro de que deseas cancelar esta reservación?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, cancelar',
      rejectLabel: 'Volver',
      accept: () => {
        void this.store.cancelReservation(reservation.id).then((ok) => {
          if (ok) this.detailVisible.set(false);
        });
      },
    });
  }

  private syncReservationRange(): void {
    this.store.setReservationRange(startOfMonth(this.viewDate()), endOfMonth(this.viewDate()));
  }

  toggleRoom(roomId: string): void {
    this.hiddenRoomIds.update((current) => {
      const next = new Set(current);
      if (next.has(roomId)) next.delete(roomId);
      else next.add(roomId);
      return next;
    });
  }

  setAllRooms(visible: boolean): void {
    this.hiddenRoomIds.set(
      visible ? new Set<string>() : new Set(this.store.rooms().map((room) => room.id)),
    );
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

  openCreate(date?: Date): void {
    this.editingReservation.set(null);
    this.dialogDate.set(date ?? nextBusinessDate(new Date()));
    this.dialogVisible.set(true);
  }

  openEdit(): void {
    const reservation = this.selectedReservation();
    if (!reservation) return;
    this.detailVisible.set(false);
    this.editingReservation.set(reservation);
    this.dialogDate.set(reservation.startDate);
    this.dialogVisible.set(true);
  }

  onDayClicked(day: { date: Date }): void {
    this.view.set('day');
    this.viewDate.set(normalizeViewDate(day.date, 'day'));
  }

  onMonthCellContextMenu(event: MouseEvent, date: Date, menu: ContextMenu): void {
    if (!this.permissionService.hasPermission('reserva_sala_juntas.crear')) {
      return;
    }
    this.contextMenuDate.set(date);
    menu.show(event);
  }

  onHourSegmentClicked(event: { date: Date }): void {
    this.openCreate(event.date);
  }

  openEvent(event: ReservationEvent, sourceEvent?: Event): void {
    sourceEvent?.stopPropagation();
    this.selectedReservation.set(event.meta.reservation);
    this.detailVisible.set(true);
  }

  protected ReservationStatus = ReservationStatus;
}
