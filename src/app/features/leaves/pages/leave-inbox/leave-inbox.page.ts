import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { ToastService } from '../../../../core/services/toast.service';
import { resolveErrorDetails } from '../../../../core/utils/error.utils';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { LeaveStatusTagComponent } from '../../components/leave-status-tag/leave-status-tag.component';
import { LeaveListItem } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';
import { formatDate } from '../../utils/leave.utils';
import { firstValueFrom } from 'rxjs';
import { PIcon } from '@primeicons/angular';

@Component({
  selector: 'app-leave-inbox-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonModule,
    TableModule,
    EmptyStateComponent,
    HeaderPageSectionComponent,
    LeaveStatusTagComponent,
    PIcon,
  ],
  templateUrl: './leave-inbox.page.html',
})
export class LeaveInboxPage implements OnInit {
  protected readonly items = signal<LeaveListItem[]>([]);
  protected readonly loading = signal(false);
  protected readonly formatDate = formatDate;
  protected scope: 'approve' | 'follow' | 'emergency' = 'approve';
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(LeaveService);
  private readonly toast = inject(ToastService);
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.scope = this.route.snapshot.data['scope'] ?? 'approve';
    const title =
      this.scope === 'follow'
        ? 'Seguimiento RH'
        : this.scope === 'emergency'
          ? 'Autorización de emergencia'
          : 'Autorización de permisos';
    this.pageHeader.setTitle(title);
    void this.load();
  }

  protected open(id: string): void {
    void this.router.navigate(['/permisos/solicitudes', id]);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.items.set(await firstValueFrom(this.service.getInbox(this.scope)));
    } catch (error) {
      this.toast.error('No se pudo cargar la bandeja', resolveErrorDetails(error).message);
    } finally {
      this.loading.set(false);
    }
  }
}
