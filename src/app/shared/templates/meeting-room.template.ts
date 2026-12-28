import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { PIcon } from '@primeicons/angular';
import { ButtonModule } from 'primeng/button';
import { AuthStore } from '../../features/auth/stores/auth.store';
import { SOLUTION_PERMISSIONS } from '../../core/config/solutions.config';

interface ResourceNavItem {
  label: string;
  route: string;
  icon: string;
  manageOnly: boolean;
}

@Component({
  selector: 'meeting-room-template',
  templateUrl: './meeting-room.template.html',
  imports: [ButtonModule, PIcon, RouterOutlet, RouterLink, RouterLinkActive],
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

  protected readonly isReadOnlyCalendar = computed(() =>
    (this.currentUrl() ?? '').startsWith('/calendario-salas-juntas'),
  );
  protected readonly isCalendarView = computed(() =>
    (this.currentUrl() ?? '').includes('/reservaciones'),
  );
  protected readonly isKiosksSection = computed(() =>
    (this.currentUrl() ?? '').startsWith('/salas/kioscos'),
  );
  protected readonly canManageResources = computed(() =>
    this.authStore.hasPermission(SOLUTION_PERMISSIONS.salas.gestionarSalas),
  );

  protected readonly headerIcon = computed(() => (this.isKiosksSection() ? 'desktop' : 'calendar'));

  protected readonly pageTitle = computed(() => {
    if (this.isReadOnlyCalendar()) return 'Calendario de reservación de salas';
    if (this.isKiosksSection()) {
      return this.isCalendarView() ? 'Reserva de kioscos multimedia' : 'Administración de kioscos multimedia';
    }
    return this.isCalendarView() ? 'Reserva de salas de juntas' : 'Administración de salas';
  });

  protected readonly pageDescription = computed(() => {
    if (this.isReadOnlyCalendar()) {
      return 'Revisa la disponibilidad y estatus de las salas de juntas';
    }
    if (this.isKiosksSection()) {
      return this.isCalendarView()
        ? 'Consulta disponibilidad y agenda reservaciones de kioscos multimedia.'
        : 'Crea, edita y administra los kioscos multimedia disponibles para reservación.';
    }
    return this.isCalendarView()
      ? 'Consulta disponibilidad, agenda reuniones y revisa la ocupación de todas las salas. Lunes a sábado.'
      : 'Crea, edita y administra las salas de juntas disponibles para reservación.';
  });

  protected readonly navItems = computed<ResourceNavItem[]>(() => {
    const items: ResourceNavItem[] = [
      { label: 'Salas', route: '/salas', icon: 'building', manageOnly: true },
      { label: 'Calendario salas', route: '/salas/reservaciones', icon: 'calendar', manageOnly: false },
      { label: 'Kioscos', route: '/salas/kioscos', icon: 'desktop', manageOnly: true },
      { label: 'Calendario kioscos', route: '/salas/kioscos/reservaciones', icon: 'desktop', manageOnly: false },
    ];
    return items.filter((item) => !item.manageOnly || this.canManageResources());
  });

  protected logout(): void {
    this.authStore.logout();
    void this.router.navigate(['/']);
  }
}
