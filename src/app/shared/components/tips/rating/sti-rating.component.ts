import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  STI_LEVELS,
  StiTipRating,
  stiFormatDate,
  stiLevelLabel,
  stiMeter,
  stiRatingSummary,
} from '../sti.models';

@Component({
  selector: 'sti-rating',
  standalone: true,
  templateUrl: './sti-rating.component.html',
  styleUrl: './sti-rating.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StiRatingComponent {
  readonly ratings = input<readonly StiTipRating[]>([]);

  protected readonly levels = STI_LEVELS;
  protected readonly meter = stiMeter;
  protected readonly levelLabel = stiLevelLabel;
  protected readonly formatDate = stiFormatDate;

  protected readonly summary = computed(() => stiRatingSummary(this.ratings()));
  protected readonly averageLabel = computed(() => this.summary().average.toFixed(1));
  protected readonly averageLevel = computed(() => stiLevelLabel(this.summary().average));
  protected readonly comments = computed(() =>
    this.ratings()
      .filter((r) => !!r.message?.trim())
      .sort((a, b) => (b.gradingDate ?? '').localeCompare(a.gradingDate ?? '')),
  );
}
