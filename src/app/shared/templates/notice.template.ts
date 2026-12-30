import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Sidebar } from '@primeicons/angular';
import { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';
import { SidebarModule } from 'primeng/sidebar';
import { COMUNICACION_MENU } from '../../core/config/menu.config';
import { AuthStore } from '../../features/auth/stores/auth.store';
import { HeaderTitleComponent } from '../components/header-title/header-title.component';
import { SidebarMenuComponent } from '../components/sidebar-menu/sidebar-menu.component';
import { SidebarHeaderComponent } from '../components/sidebar-menu/sidebar-header.component';
import { SidebarFooterComponent } from '../components/sidebar-menu/sidebar-footer.component';

@Component({
  selector: 'notice-template',
  templateUrl: './notice.template.html',
  imports: [
    SidebarModule,
    ButtonModule,
    Sidebar,
    MenuModule,
    RouterOutlet,
    HeaderTitleComponent,
    SidebarMenuComponent,
    SidebarHeaderComponent,
    SidebarFooterComponent
],
})
export class NoticeTemplate {
  protected readonly isMobile = signal(false);
  protected readonly mobileNavOpen = signal(false);
  protected readonly sidebarOpen = computed(
    () => !this.isMobile() || this.mobileNavOpen(),
  );

  protected readonly menuItems = COMUNICACION_MENU;
  protected readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly userItems: MenuItem[] = [
    {
      label: 'Opciones',
      items: [
        {
          label: 'Cerrar sesión',
          icon: 'sign-out',
          command: () => this.logout(),
        },
        { label: 'Regresar al hub', icon: 'th-large', command: () => this.goToHub() }
      ],
    },
  ];

  constructor() {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    this.isMobile.set(mediaQuery.matches);
    mediaQuery.addEventListener('change', (event) => this.isMobile.set(event.matches));
  }

  protected closeNav(): void {
    if (this.isMobile()) this.mobileNavOpen.set(false);
  }

  private logout(): void {
    this.authStore.logout();
    void this.router.navigate(['/']);
  }

  private goToHub(): void {
    void this.router.navigate(['/', 'hub']);
  }
}
