import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { PublicHeaderComponent } from '../../../news/components/public-header/public-header.component';
import {
  StiTip,
  SistemasTeInformaService,
  stiCategory,
  stiCommand,
  stiFormatDate,
  stiRelativeTime,
  stiTypeLabel,
} from '../../../../shared/components/tips';
import { TipTypeEnum } from '../../../tips-admin/enums';
import { TipDetailDto, TipTypeFilter } from '../../../tips-admin/models/tip-admin.model';
import { PublicTipsStore } from '../../../tips-admin/stores/public-tips.store';
import { TIP_TYPE_FILTER_OPTIONS } from '../../../tips-admin/utils/tip.utils';

const CATEGORY_STYLES: Record<string, { chip: string; icon: string }> = {
  sabias: {
    chip: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: 'text-amber-500',
  },
  seguridad: {
    chip: 'border-rose-200 bg-rose-50 text-rose-800',
    icon: 'text-rose-500',
  },
  recomendacion: {
    chip: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: 'text-emerald-600',
  },
  tutorial: {
    chip: 'border-sky-200 bg-sky-50 text-sky-800',
    icon: 'text-sky-500',
  },
};

const TYPE_ICONS: Record<string, string> = {
  [TipTypeEnum.DID_YOU_KNOW]: 'lightbulb',
  [TipTypeEnum.SECURITY]: 'shield',
  [TipTypeEnum.RECOMMENDATION]: 'check-circle',
  [TipTypeEnum.TUTORIAL]: 'list-check',
};

@Component({
  selector: 'app-public-tips-page',
  templateUrl: './public-tips.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, RouterLink, PIcon, PublicHeaderComponent],
})
export class PublicTipsPage implements OnInit {
  protected readonly year = new Date().getFullYear();
  protected readonly store = inject(PublicTipsStore);
  private readonly sti = inject(SistemasTeInformaService);

  protected readonly typeOptions = TIP_TYPE_FILTER_OPTIONS;
  protected readonly selectedType = signal<TipTypeFilter>('All');

  protected readonly tips = computed(() => {
    const type = this.selectedType();
    const items = this.store.items();
    return type === 'All' ? items : items.filter((tip) => tip.type === type);
  });

  protected readonly typeLabel = stiTypeLabel;
  protected readonly category = stiCategory;
  protected readonly command = stiCommand;
  protected readonly relativeTime = stiRelativeTime;
  protected readonly formatDate = stiFormatDate;

  ngOnInit(): void {
    void this.store.load();
  }

  protected chipClass(type: StiTip['type']): string {
    return CATEGORY_STYLES[stiCategory(type)]?.chip ?? 'border-neutral-200 bg-neutral-100 text-neutral-700';
  }

  protected iconClass(type: StiTip['type']): string {
    return CATEGORY_STYLES[stiCategory(type)]?.icon ?? 'text-brand-600';
  }

  protected icon(type: StiTip['type']): string {
    return TYPE_ICONS[type] ?? 'lightbulb';
  }

  protected openTip(tip: TipDetailDto): void {
    this.sti.openTip(tip);
  }
}
