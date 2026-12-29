import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { SearchInputComponent } from '../../../../shared/components/search-input/search-input.component';
import { TipAdminDto } from '../../models/tip-admin.model';
import { TipsAdminStore } from '../../stores/tips-admin.store';

@Component({
  selector: 'app-tips-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, ButtonModule, TableModule, TagModule, TooltipModule, PIcon, EmptyStateComponent, FormDialogComponent, HeaderPageSectionComponent, SearchInputComponent],
  templateUrl: './tips-list.page.html',
})
export class TipsListPage implements OnInit {
  protected readonly store = inject(TipsAdminStore);
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);

  protected readonly removeTarget = signal<TipAdminDto | null>(null);
  protected readonly removeDialogVisible = signal(false);

  ngOnInit(): void {
    this.pageHeader.setTitle('Consejos');
    void this.store.resetFilters();
  }

  protected onSearch(search: string): void {
    void this.store.setSearch(search);
  }

  protected create(): void {
    void this.router.navigate(['/app/consejos/nuevo']);
  }

  protected edit(id: string): void {
    void this.router.navigate(['/app/consejos', id, 'editar']);
  }

  protected requestRemove(item: TipAdminDto): void {
    this.removeTarget.set(item);
    this.removeDialogVisible.set(true);
  }

  protected async confirmRemove(): Promise<void> {
    const target = this.removeTarget();
    if (!target) return;
    const ok = await this.store.remove(target.id);
    if (!ok) return;
    this.removeTarget.set(null);
    this.removeDialogVisible.set(false);
  }

  protected audienceLabel(item: TipAdminDto): string {
    return item.sendEmail ? 'Landing + correo' : 'Solo landing';
  }
}
