import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { ToastService } from '../../../../core/services/toast.service';
import { resolveErrorDetails } from '../../../../core/utils/error.utils';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { LeaveStatusTagComponent } from '../../components/leave-status-tag/leave-status-tag.component';
import { LeaveListItem, LeaveStatus } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';
import { formatDate, toDateOnly } from '../../utils/leave.utils';
import { PIcon } from '@primeicons/angular';

@Component({
  selector: 'app-leave-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ButtonModule,
    DatePickerModule,
    SelectModule,
    TableModule,
    EmptyStateComponent,
    HeaderPageSectionComponent,
    LeaveStatusTagComponent,
    PIcon,
  ],
  templateUrl: './leave-history.page.html',
})
export class LeaveHistoryPage implements OnInit {
  protected readonly items = signal<LeaveListItem[]>([]);
  protected readonly loading = signal(false);
  protected readonly formatDate = formatDate;
  protected status: LeaveStatus | '' = '';
  protected kind: '' | 'true' | 'false' = '';
  protected from: Date | null = null;
  protected to: Date | null = null;
  protected readonly statuses = [
    { label: 'Todas', value: '' },
    { label: 'Aprobadas', value: 'Approved' },
    { label: 'Denegadas', value: 'Denied' },
    { label: 'Pendiente de supervisor', value: 'PendingSupervisor' },
    { label: 'Pendiente de gerente', value: 'PendingManager' },
    { label: 'Pendiente de dirección', value: 'PendingDirector' },
    { label: 'Pendiente de RH', value: 'PendingHumanResources' },
  ];
  protected readonly kinds = [
    { label: 'Individuales y grupales', value: '' },
    { label: 'Individuales', value: 'false' },
    { label: 'Grupales', value: 'true' },
  ];
  private readonly service = inject(LeaveService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setTitle('Historial de permisos');
    void this.search();
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    try {
      this.items.set(
        await firstValueFrom(
          this.service.getHistory({
            status: this.status,
            isGroup: this.kind,
            from: this.from ? toDateOnly(this.from) : '',
            to: this.to ? toDateOnly(this.to) : '',
          }),
        ),
      );
    } catch (error) {
      this.toast.error('No se pudo consultar el historial', resolveErrorDetails(error).message);
    } finally {
      this.loading.set(false);
    }
  }

  protected open(id: string): void {
    void this.router.navigate(['/permisos/solicitudes', id]);
  }
}
