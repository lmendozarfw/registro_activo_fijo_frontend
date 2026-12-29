import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { SearchInputComponent } from '../../../../shared/components/search-input/search-input.component';
import {
  TipActiveFilter,
  TipLandingFilter,
  TipListDto,
  TipTypeFilter,
} from '../../models/tip-admin.model';
import { TipsAdminStore } from '../../stores/tips-admin.store';
import {
  TIP_ACTIVE_FILTER_OPTIONS,
  TIP_LANDING_FILTER_OPTIONS,
  TIP_TYPE_FILTER_OPTIONS,
  channelsLabel,
  tipTypeLabel,
} from '../../utils/tip.utils';

@Component({
  selector: 'app-tips-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    ButtonModule,
    SelectModule,
    TableModule,
    TagModule,
    TooltipModule,
    PIcon,
    EmptyStateComponent,
    FormDialogComponent,
    HeaderPageSectionComponent,
    SearchInputComponent,
  ],
  templateUrl: './tips-list.page.html',
})
export class TipsListPage implements OnInit {
  protected readonly store = inject(TipsAdminStore);
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly typeOptions = TIP_TYPE_FILTER_OPTIONS;
  protected readonly activeOptions = TIP_ACTIVE_FILTER_OPTIONS;
  protected readonly landingOptions = TIP_LANDING_FILTER_OPTIONS;
  protected readonly channelsLabel = channelsLabel;
  protected readonly tipTypeLabel = tipTypeLabel;

  protected readonly typeControl = new FormControl<TipTypeFilter>('All', {
    nonNullable: true,
  });
  protected readonly activeControl = new FormControl<TipActiveFilter>('All', {
    nonNullable: true,
  });
  protected readonly landingControl = new FormControl<TipLandingFilter>('All', {
    nonNullable: true,
  });

  protected readonly removeTarget = signal<TipListDto | null>(null);
  protected readonly removeDialogVisible = signal(false);

  ngOnInit(): void {
    this.pageHeader.setTitle('Consejos');

    this.typeControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((type) => {
      void this.store.setType(type);
    });

    this.activeControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((active) => {
        void this.store.setActive(active);
      });

    this.landingControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        void this.store.setShowOnLandingPage(value);
      });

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

  protected toggleActive(item: TipListDto): void {
    void (item.active ? this.store.inactivate(item.id) : this.store.activate(item.id));
  }

  protected requestRemove(item: TipListDto): void {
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
}
