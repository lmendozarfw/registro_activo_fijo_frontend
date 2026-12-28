import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { PIcon } from '@primeicons/angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { AuthStore } from '../../../auth/stores/auth.store';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { LeaveStatusTagComponent } from '../../components/leave-status-tag/leave-status-tag.component';
import { LeaveStore } from '../../stores/leave.store';
import { formatDate, formatTime, leaveKindLabel } from '../../utils/leave.utils';

@Component({
  selector: 'app-leave-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FormsModule,
    ButtonModule,
    TextareaModule,
    HeaderPageSectionComponent,
    LeaveStatusTagComponent,
    PIcon,
  ],
  templateUrl: './leave-detail.page.html',
})
export class LeaveDetailPage implements OnInit {
  protected readonly store = inject(LeaveStore);
  protected readonly auth = inject(AuthStore);
  protected readonly formatDate = formatDate;
  protected readonly formatTime = formatTime;
  protected readonly leaveKindLabel = leaveKindLabel;
  protected readonly comment = signal('');
  protected readonly kept = signal<string[]>([]);
  protected readonly canDecide = computed(() => {
    const detail = this.store.detail();
    if (!detail) return false;
    const has = (code: string) => this.auth.hasPermission(code);
    if (detail.status === 'PendingSupervisor')
      return has('solicitud_permisos.autorizar_supervisor');
    if (detail.status === 'PendingManager') return has('solicitud_permisos.autorizar_gerente');
    if (detail.status === 'PendingDirector') return has('solicitud_permisos.autorizar_director');
    if (detail.status === 'PendingHumanResources') return has('solicitud_permisos.rh_seguimiento');
    return false;
  });
  protected readonly canEmergency = computed(() => {
    const status = this.store.detail()?.status;
    return (
      !!status &&
      status !== 'Approved' &&
      status !== 'Denied' &&
      this.auth.hasPermission('solicitud_permisos.rh_emergencia')
    );
  });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);

  constructor() {
    effect(() => {
      const detail = this.store.detail();
      if (!detail) return;
      this.kept.set(
        detail.members.filter((member) => member.included).map((member) => member.employeeId),
      );
    });
  }

  protected toggleMember(id: string, checked: boolean): void {
    this.kept.update((current) =>
      checked ? [...new Set([...current, id])] : current.filter((item) => item !== id),
    );
  }

  protected async decide(approve: boolean, emergency = false): Promise<void> {
    const detail = this.store.detail();
    if (!detail) return;
    await this.store.decide(
      detail.id,
      approve,
      this.comment(),
      detail.isGroup ? this.kept() : null,
      emergency,
    );
  }

  ngOnInit(): void {
    this.pageHeader.setTitle('Detalle de permiso');
    const id = this.route.snapshot.paramMap.get('id');
    if (id) void this.store.loadDetail(id);
  }

  protected back(): void {
    void this.router.navigate(['/permisos/solicitudes']);
  }
}
