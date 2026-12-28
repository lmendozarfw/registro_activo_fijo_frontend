import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { LeaveStatusTagComponent } from '../../components/leave-status-tag/leave-status-tag.component';
import { LeaveStore } from '../../stores/leave.store';
import { formatDate, leaveKindLabel } from '../../utils/leave.utils';
import {PIcon} from "@primeicons/angular";

@Component({
  selector: 'app-my-leaves-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    ButtonModule,
    TableModule,
    EmptyStateComponent,
    HeaderPageSectionComponent,
    LeaveStatusTagComponent,
    PIcon,
  ],
  templateUrl: './my-leaves.page.html',
})
export class MyLeavesPage implements OnInit {
  protected readonly store = inject(LeaveStore);
  protected readonly formatDate = formatDate;
  protected readonly leaveKindLabel = leaveKindLabel;
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setTitle('Mis solicitudes');
    void this.store.loadMine();
  }

  protected create(): void {
    void this.router.navigate(['/permisos/solicitud']);
  }

  protected open(id: string): void {
    void this.router.navigate(['/permisos/solicitudes', id]);
  }
}
