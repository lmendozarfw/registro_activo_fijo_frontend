import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { PIcon } from '@primeicons/angular';
import { ButtonModule } from 'primeng/button';
import { AuthStore } from '../../features/auth/stores/auth.store';

@Component({
  selector: 'meeting-room-template',
  templateUrl: './meeting-room.template.html',
  imports: [ButtonModule, PIcon, RouterOutlet, RouterLink],
})
export class MeetingRoomTemplate {
  protected readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly isCalendarView = computed(() => (this.currentUrl() ?? '').includes('/reservaciones'));
  protected readonly isReadOnlyCalendar = computed(() => (this.currentUrl() ?? '').includes('/calendario-salas-juntas'));
  protected readonly pageTitle = computed(() =>
    this.isCalendarView() ? 'Reserva de salas de juntas' : this.isReadOnlyCalendar() ? 'Calendario de reservación de salas' : 'Administración de salas',
  );
  protected readonly pageDescription = computed(() =>
    this.isCalendarView()
      ? 'Consulta disponibilidad, agenda reuniones y revisa la ocupación de todas las salas. Lunes a sábado.' :
      this.isReadOnlyCalendar() ? 'Revisa la disponibilidad y estatus de las salas de juntas'
      : 'Crea, edita y administra las salas de juntas disponibles para reservación.',
  );
  protected readonly switchLabel = computed(() => (this.isCalendarView() ? 'Ver salas' : 'Ver calendario'));
  protected readonly switchIcon = computed(() => (this.isCalendarView() ? 'building' : 'calendar'));
  protected readonly switchRoute = computed(() => (this.isCalendarView() ? '/salas' : '/salas/reservaciones'));

  protected logout(): void {
    this.authStore.logout();
    void this.router.navigate(['/']);
  }
}
