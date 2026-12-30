import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { SelectModule } from 'primeng/select';
import { endOfDay, startOfDay } from 'date-fns';
import { firstValueFrom } from 'rxjs';
import { MeetingRoom, Reservation, ReservationStatus } from '../../models/room-reservations.model';
import { RoomReservationsService } from '../../services/room-reservations.service';
import { STATUS_DOT_COLORS, STATUS_LABELS } from '../../utils/room-reservations.utils';

type RoomOption = { label: string; value: string; location: string };

@Component({
  selector: 'app-room-status-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, RouterLink, PIcon, SelectModule],
  templateUrl: './room-status.page.html',
})
export class RoomStatusPage implements OnInit {
  private readonly service = inject(RoomReservationsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly rooms = signal<MeetingRoom[]>([]);
  protected readonly selectedRoomId = signal<string | null>(null);
  protected readonly reservations = signal<Reservation[]>([]);
  protected readonly loading = signal(false);
  protected readonly now = signal(new Date());
  protected readonly ReservationStatus = ReservationStatus;

  protected readonly roomOptions = computed<RoomOption[]>(() =>
    this.rooms()
      .filter((r) => r.active)
      .map((r) => ({ label: r.name, value: r.id, location: r.location })),
  );

  protected readonly selectedRoom = computed(() =>
    this.rooms().find((r) => r.id === this.selectedRoomId()) ?? null,
  );

  protected readonly todayReservations = computed(() => {
    const roomId = this.selectedRoomId();
    if (!roomId) return [] as Reservation[];
    return this.reservations()
      .filter((r) => r.meetingRoomId === roomId && r.status !== ReservationStatus.CANCELLED)
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  });

  protected readonly currentReservation = computed(() => {
    const now = this.now().getTime();
    return this.todayReservations().find((r) => r.status !== ReservationStatus.COMPLETED && r.startDate.getTime() <= now && r.endDate.getTime() > now) ?? null;
  });

  protected readonly nextReservation = computed(() => {
    const now = this.now().getTime();
    const current = this.currentReservation();
    return this.todayReservations().find((r) => r.id !== current?.id && r.status === ReservationStatus.RESERVED && r.startDate.getTime() > now) ?? null;
  });

  protected readonly featuredReservation = computed(() => this.currentReservation() ?? this.nextReservation());

  protected readonly featuredLabel = computed(() => {
    if (this.currentReservation()) return 'En curso ahora';
    if (this.nextReservation()) return 'Próxima reservación';
    return 'Sin reservaciones pendientes';
  });

  protected readonly upcomingReservations = computed(() => {
    const featured = this.featuredReservation();
    const now = this.now().getTime();
    return this.todayReservations().filter((r) => {
      if (featured && r.id === featured.id) return false;
      return r.endDate.getTime() > now && r.status !== ReservationStatus.COMPLETED;
    });
  });

  protected readonly pastReservations = computed(() => {
    const featured = this.featuredReservation();
    const now = this.now().getTime();
    return this.todayReservations()
      .filter((r) => {
        if (featured && r.id === featured.id) return false;
        return r.endDate.getTime() <= now || r.status === ReservationStatus.COMPLETED;
      })
      .reverse();
  });

  protected readonly availableNow = computed(() => !!this.selectedRoomId() && !this.currentReservation());

  async ngOnInit(): Promise<void> {
    const clock = setInterval(() => this.now.set(new Date()), 30_000);
    this.destroyRef.onDestroy(() => clearInterval(clock));
    await this.loadRooms();
    const refresh = setInterval(() => void this.loadReservations(), 60_000);
    this.destroyRef.onDestroy(() => clearInterval(refresh));
  }

  async onRoomChange(roomId: string | null): Promise<void> {
    this.selectedRoomId.set(roomId);
    await this.loadReservations();
  }

  protected statusLabel(status: ReservationStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

  protected statusColor(status: ReservationStatus): string {
    return STATUS_DOT_COLORS[status] ?? '#9ca3af';
  }

  protected minutesUntil(date: Date): number {
    return Math.max(0, Math.round((date.getTime() - this.now().getTime()) / 60000));
  }

  protected timeLabel(reservation: Reservation): string {
    if (this.currentReservation()?.id === reservation.id) {
      const mins = this.minutesUntil(reservation.endDate);
      return mins <= 1 ? 'Termina en menos de 1 min' : `Termina en ${mins} min`;
    }
    if (this.nextReservation()?.id === reservation.id) {
      const mins = this.minutesUntil(reservation.startDate);
      if (mins <= 0) return 'Comienza en instantes';
      if (mins < 60) return `Comienza en ${mins} min`;
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return m ? `Comienza en ${h} h ${m} min` : `Comienza en ${h} h`;
    }
    return '';
  }

  private async loadRooms(): Promise<void> {
    try {
      const rooms = await firstValueFrom(this.service.getActiveRooms());
      const sorted = [...rooms].sort((a, b) => a.name.localeCompare(b.name));
      this.rooms.set(sorted);
      if (!this.selectedRoomId() && sorted.length) {
        this.selectedRoomId.set(sorted[0].id);
        await this.loadReservations();
      }
    } catch {
      this.rooms.set([]);
    }
  }

  private async loadReservations(): Promise<void> {
    const roomId = this.selectedRoomId();
    if (!roomId) { this.reservations.set([]); return; }
    this.loading.set(true);
    try {
      const now = new Date();
      const items = await firstValueFrom(this.service.getReservations(startOfDay(now), endOfDay(now)));
      this.reservations.set(items);
      this.now.set(new Date());
    } catch {
      this.reservations.set([]);
    } finally {
      this.loading.set(false);
    }
  }
}
