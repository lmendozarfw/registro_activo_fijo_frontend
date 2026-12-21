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
import { differenceInMinutes, endOfMonth, format, isBefore, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { Router, RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonDirective } from 'primeng/button';
import { AuthStore } from '../../../auth/stores/auth.store';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { ReservationDialogComponent } from '../../components/reservation-dialog/reservation-dialog.component';
import { RoomReservationsStore } from '../../stores/room-reservations.store';
import { MEETING_ROOM_STATUS, ReservationStatus, ReservationStatusFilter } from '../../models/room-reservations.model';
import { SearchInputComponent } from '../../../../shared/components/search-input/search-input.component';
import { Select } from 'primeng/select';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Table } from 'primeng/table';
import { DatePipe } from '@angular/common';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-rooms-page',
  templateUrl: './rooms.page.html',
  imports: [
    PIcon,
    ButtonDirective,
    SearchInputComponent,
    Select,
    Table,
    DatePipe,
    EmptyStateComponent,
    ReactiveFormsModule
],
  providers: [],
})
export class RoomsPage {
  private readonly router = inject(Router);
  protected readonly store = inject(RoomReservationsStore);
  protected readonly authStore = inject(AuthStore);

  protected readonly statusOptions: { label: string; value: ReservationStatus }[] = MEETING_ROOM_STATUS;

  protected readonly statusControl = new FormControl<ReservationStatusFilter>(ReservationStatusFilter.ALL, {
    nonNullable: true,
  });

  viewItems = computed(() => {
    return this.store.rooms();
  });
  constructor() {
    void this.store.load();
  }

  protected onSearch(search: string): void {
    // void this.store.setSearch(search);
  }
}
