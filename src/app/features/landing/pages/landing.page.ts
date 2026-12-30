import { Component, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonDirective } from 'primeng/button';
import { InputPassword } from 'primeng/inputpassword';
import { InputText } from 'primeng/inputtext';
import { FormLabelComponent } from '../../../shared/components/form-label/form-label.component';
import { QrScannerComponent } from '../../../shared/components/qr-scanner/qr-scanner.component';
import { SOLUTIONS, SolutionConfig } from '../../../core/config/solutions.config';
import { PermissionsService } from '../../../core/services/permissions.service';
import { ToastService } from '../../../core/services/toast.service';
import { safeReturnUrl } from '../../../core/utils/navigation.utils';
import { AuthStore } from '../../auth/stores/auth.store';
import { PublicNewsCardComponent } from '../../news/components/public-news-card/public-news-card.component';
import { PublicNewsStore } from '../../news/stores/public-news.store';
import { SharePointAccessCardComponent } from '../../sharepoint/components/sharepoint-access-card/sharepoint-access-card.component';
import { PublicSharePointAccessStore } from '../../sharepoint/stores/sharepoint-access.store';
import { PublicWeeklyMenuStore } from '../../weekly-menu/stores/public-weekly-menu.store';
import { formatWeeklyMenuPeriod } from '../../weekly-menu/utils/weekly-menu.utils';
import { AnimateOnScrollDirective } from '../../../core/directives/animate-on-scroll.directive';
import { ParticlesCanvasComponent } from '../../../shared/components/particles/particles-canvas.component';
import { SistemasTeInformaService } from '../../../shared/components/tips';
import { HubConnectionBuilder } from '@microsoft/signalr';
import { environment } from '../../../../environments/environment';
import { TipDetailDto } from '../../tips-admin/models/tip-admin.model';
import { TipsAdminStore } from '../../tips-admin/stores/tips-admin.store';
import { PublicTipsStore } from '../../tips-admin/stores/public-tips.store';

@Component({
  selector: 'app-landing-page',
  templateUrl: './landing.page.html',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PIcon,
    ButtonDirective,
    InputText,
    InputPassword,
    FormLabelComponent,
    QrScannerComponent,
    PublicNewsCardComponent,
    SharePointAccessCardComponent,
    AnimateOnScrollDirective,
    ParticlesCanvasComponent
  ],
  styles: [`
  
  
.footer-wave {
  display: block;
  width: 100%;
  height: 100px;
}

footer {
  background: #080808;
}

  `]
})
export class LandingPage implements OnInit, OnDestroy {
  protected readonly authStore = inject(AuthStore);
  protected readonly publicNews = inject(PublicNewsStore);
  protected readonly publicWeeklyMenu = inject(PublicWeeklyMenuStore);
  protected readonly sharepointStore = inject(PublicSharePointAccessStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly permissions = inject(PermissionsService);
  private readonly toast = inject(ToastService);
  private readonly qrScanner = viewChild(QrScannerComponent);
  private readonly sti = inject(SistemasTeInformaService);
  private readonly tipStore = inject(TipsAdminStore);
  private readonly publicTips = inject(PublicTipsStore);

  readonly menuOpen = signal(false);
  readonly loginMode = signal<'manual' | 'qr'>('manual');
  readonly passwordMask = signal(true);
  readonly badgeUser = signal<string | null>(null);
  private readonly returnUrl = signal<string | null>(
    safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl')),
  );

  readonly loginForm = new FormGroup({
    user: new FormControl('', [Validators.required]),
    password: new FormControl('', [Validators.required]),
  });

  readonly year = new Date().getFullYear();

  readonly solutions: SolutionConfig[] = SOLUTIONS;

  readonly otherTools = [
    {
      url: 'https://riverline.clickup.com/login',
      title: 'ClickUp',
      description: 'Una plataforma de gestión de proyectos y productividad todo en uno.'
    },
    {
      url: 'https://www.microsoft365.com',
      title: 'Microsoft 365',
      description: 'Suite de servicios por suscripción de Microsoft que proporciona acceso a aplicaciones de productividad.'
    }
  ];

  protected readonly weeklyMenuImageUrl = computed(
    () => this.publicWeeklyMenu.current()?.image?.url ?? null,
  );
  protected readonly weeklyMenuFileName = computed(
    () => this.publicWeeklyMenu.current()?.image?.originalFileName ?? 'Menú semanal',
  );
  protected readonly weeklyMenuTitle = computed(
    () => this.publicWeeklyMenu.current()?.title?.trim() || 'Menú semanal',
  );
  protected readonly weeklyMenuPeriod = computed(() => {
    const current = this.publicWeeklyMenu.current();
    return current
      ? formatWeeklyMenuPeriod(current.startDate, current.endDate)
      : null;
  });

  private readonly connection = new HubConnectionBuilder()
    .withUrl(`${environment.apiUrl}/hubs/tips`)
    .withAutomaticReconnect()
    .build();

  constructor() {
    this.connection.on('PublishedTip', (tip: TipDetailDto) => {
      this.tipStore.addClientTip(tip);
      this.publicTips.addTip(tip);
      this.sti.showTip(tip);
    });

    void this.connection.start();
  }

  ngOnInit(): void {
    void this.publicNews.loadFeatured(3);
    void this.publicWeeklyMenu.loadCurrent();
    void this.sharepointStore.load();
  }

  ngOnDestroy(): void {
    void this.connection.stop();
  }

  get userError(): string | null {
    const control = this.loginForm.get('user');
    if (!control || (!control.touched && !control.dirty) || !control.errors) return null;
    if (control.errors['required']) return 'El usuario es obligatorio';
    return null;
  }

  get passwordError(): string | null {
    const control = this.loginForm.get('password');
    if (!control || (!control.touched && !control.dirty) || !control.errors) return null;
    if (control.errors['required']) return 'La contraseña es obligatoria';
    return null;
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  setLoginMode(mode: 'manual' | 'qr'): void {
    this.badgeUser.set(null);
    this.loginMode.set(mode);
  }

  togglePasswordMask(): void {
    this.passwordMask.update((mask) => !mask);
  }

  openSolution(event: Event, solution: SolutionConfig): void {
    if (solution.external) return;
    event.preventDefault();

    if (!this.authStore.isAuthenticated()) {
      this.returnUrl.set(solution.route);
      this.toast.info(
        'Inicia sesión',
        `Accede con tus credenciales para entrar a ${solution.name}.`,
      );
      document.getElementById('acceso')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!this.permissions.hasPermission(solution.permission)) {
      void this.router.navigate(['/sin-acceso'], {
        queryParams: {
          solution: solution.code,
          permission: solution.permission,
          returnUrl: solution.route,
        },
      });
      return;
    }

    void this.router.navigateByUrl(solution.route);
  }

  onBadgeScanned(decodedText: string): void {
    if (this.authStore.loading()) return;
    const credentials = parseBadgeQr(decodedText);
    if (!credentials) {
      this.toast.warning('El QR escaneado no contiene credenciales válidas');
      this.qrScanner()?.resume();
      return;
    }
    this.badgeUser.set(credentials.username);
    void this.doLogin(credentials.username, credentials.password);
  }

  async onSubmit(): Promise<void> {
    if (this.authStore.loading()) return;
    if (!this.loginForm.valid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    const { user: username, password } = this.loginForm.value;
    await this.doLogin(username!, password!);
  }

  private resumeScanner(): void {
    this.qrScanner()?.resume();
  }

  private async doLogin(username: string, password: string): Promise<void> {
    await this.authStore.login(username, password);
    if (this.authStore.error()) {
      this.toast.error(this.authStore.error()!);
      this.badgeUser.set(null);
      this.resumeScanner();
      return;
    }
    await this.router.navigateByUrl(this.returnUrl() ?? '/hub');
  }
}

function parseBadgeQr(raw: string): { username: string; password: string } | null {
  const user = String(raw ?? '').trim();
  return user ? { username: user, password: user } : null;
}
