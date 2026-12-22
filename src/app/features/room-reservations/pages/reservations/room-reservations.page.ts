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
import { differenceInMinutes, endOfMonth, isBefore, startOfMonth } from 'date-fns';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonDirective } from 'primeng/button';
import { AuthStore } from '../../../auth/stores/auth.store';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { ReservationDialogComponent } from '../../components/reservation-dialog/reservation-dialog.component';
import {
  MeetingRoom,
  Reservation,
  ReservationEvent,
  ReservationStatus,
  RoomColor,
} from '../../models/room-reservations.model';
import { RoomReservationsStore } from '../../stores/room-reservations.store';
import {
  colorForIndex,
  getMonthDays,
  moveViewDate,
  nextBusinessDate,
  normalizeViewDate,
  roomColorFromHex,
  STATUS_LABELS,
} from '../../utils/room-reservations.utils';
import { ReservationRangePipe } from '../../pipes/reservation-range.pipe';
import { ReservationStatusLabelPipe } from '../../pipes/reservation-status-label.pipe';
import { ReservationStatusColorPipe } from '../../pipes/reservation-status-color.pipe';
import { FixedDecimalPipe } from '../../pipes/fixed-decimal.pipe';
import { RoomNamePipe } from '../../pipes/room-name.pipe';

type CalendarMode = 'month' | 'week' | 'day';

const CANCELLED_COLOR: RoomColor = {
  primary: '#cbd5e1',
  soft: '#f1f5f9',
  text: '#64748b',
  border: '#94a3b8',
};

const STATUS_DOT_COLORS: Record<ReservationStatus, string> = {
  RESERVED: '#f33a20',
  IN_PROGRESS: '#059669',
  COMPLETED: '#2563eb',
  CANCELLED: '#737373',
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
    RouterLink,
    PIcon,
    ButtonDirective,
    FormDialogComponent,
    ReservationDialogComponent,
    ReservationRangePipe,
    ReservationStatusLabelPipe,
    ReservationStatusColorPipe,
    FixedDecimalPipe,
    RoomNamePipe,
  ],
  providers: [provideCalendar({ provide: DateAdapter, useFactory: adapterFactory })],
})
export class RoomReservationsPage {
  private readonly router = inject(Router);
  protected readonly store = inject(RoomReservationsStore);
  protected readonly authStore = inject(AuthStore);

  protected readonly view = signal<CalendarMode>('month');
  protected readonly viewDate = signal(startOfMonth(new Date()));
  protected readonly dialogVisible = signal(false);
  protected readonly dialogDate = signal<Date | null>(null);
  protected readonly detailVisible = signal(false);
  protected readonly selectedReservation = signal<Reservation | null>(null);
  protected readonly hiddenRoomIds = signal<Set<string>>(new Set<string>());
  protected readonly hiddenStatusIds = signal<Set<ReservationStatus>>(new Set<ReservationStatus>());

  protected readonly locale = 'es';
  protected readonly legendStatuses: ReservationStatus[] = [
    ReservationStatus.CANCELLED,
    ReservationStatus.IN_PROGRESS,
    ReservationStatus.COMPLETED,
    ReservationStatus.RESERVED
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

  protected readonly roomsWithColors = computed(() =>
    this.store.rooms().map((room, index) => ({
      room,
      color: room.color ? roomColorFromHex(room.color, index) : colorForIndex(index),
      visible: !this.hiddenRoomIds().has(room.id),
    })),
  );

  protected readonly visibleRooms = computed(() => {
    const hidden = this.hiddenRoomIds();
    return this.store.rooms().filter((room) => !hidden.has(room.id));
  });

  protected readonly visibleReservableRooms = computed(() =>
    this.visibleRooms().filter((room) => room.isActive && room.allowsReservations),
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
      const baseColor = reservation.color
        ? roomColorFromHex(reservation.color, roomIndex < 0 ? 0 : roomIndex)
        : room?.color
          ? roomColorFromHex(room.color, roomIndex)
          : colorForIndex(roomIndex < 0 ? 0 : roomIndex);
      const color = reservation.status === 'CANCELLED' ? CANCELLED_COLOR : baseColor;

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
          roomName: room?.name ?? 'Sala sin asignar',
          color,
          time: '',
        },
      };
    }),
  );

  protected readonly periodReservations = computed(() => {
    const start = startOfMonth(this.viewDate());
    const end = endOfMonth(this.viewDate());
    return this.visibleReservations().filter(
      (reservation) =>
        !isBefore(reservation.endDate, start) && !isBefore(end, reservation.startDate),
    );
  });

  protected readonly reservedHours = computed(() =>
    this.periodReservations()
      .filter((reservation) => reservation.status !== 'CANCELLED')
      .reduce(
        (total, reservation) =>
          total + differenceInMinutes(reservation.endDate, reservation.startDate) / 60,
        0,
      ),
  );

  protected readonly occupancy = computed(() => {
    const capacity =
      this.visibleRooms().length * getMonthDays(this.viewDate()).length * (this.dayEndHour - 9);
    if (!capacity) return 0;
    return Math.min(100, Math.round((this.reservedHours() / capacity) * 100));
  });

  protected readonly nextReservation = computed(() => {
    const now = new Date();
    return (
      [...this.visibleReservations()]
        .filter(
          (reservation) =>
            reservation.status === 'RESERVED' && !isBefore(reservation.startDate, now),
        )
        .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0] ?? null
    );
  });

  protected readonly statusCounts = computed(() => {
    const items = this.periodReservations();
    return {
      active: items.filter((item) => item.status === 'RESERVED' || item.status === 'IN_PROGRESS')
        .length,
      completed: items.filter((item) => item.status === 'COMPLETED').length,
      cancelled: items.filter((item) => item.status === 'CANCELLED').length,
    };
  });

  constructor() {
    void this.store.load();
  }

  async logout(): Promise<void> {
    this.authStore.logout();
    await this.router.navigateByUrl('/');
  }

  changeView(view: CalendarMode): void {
    this.view.set(view);
    this.viewDate.set(normalizeViewDate(this.viewDate(), view));
  }

  move(direction: -1 | 1): void {
    this.viewDate.set(moveViewDate(this.viewDate(), this.view(), direction));
  }

  today(): void {
    this.viewDate.set(normalizeViewDate(new Date(), this.view()));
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
    this.dialogDate.set(date ?? nextBusinessDate(new Date()));
    this.dialogVisible.set(true);
  }

  onDayClicked(day: { date: Date }): void {
    this.view.set('day');
    this.viewDate.set(normalizeViewDate(day.date, 'day'));
  }

  onHourSegmentClicked(event: { date: Date }): void {
    this.openCreate(event.date);
  }

  openEvent(event: ReservationEvent, sourceEvent?: Event): void {
    sourceEvent?.stopPropagation();
    this.selectedReservation.set(event.meta.reservation);
    this.detailVisible.set(true);
  }
}
