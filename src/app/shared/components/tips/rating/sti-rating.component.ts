import {
  ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, output, signal, untracked, viewChild, viewChildren,
} from '@angular/core';
import { STI_LEVELS, StiRating, stiMeter } from '../sti.models';

@Component({
  selector: 'sti-rating',
  standalone: true,
  templateUrl: './sti-rating.component.html',
  styleUrl: './sti-rating.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StiRatingComponent {
  readonly postId = input.required<string>();
  readonly rating = input<StiRating | null>(null);

  readonly rated = output<StiRating>();
  readonly cleared = output<void>();

  protected readonly levels = STI_LEVELS;
  protected readonly meter = stiMeter;

  protected readonly pending = signal<number | null>(null);
  protected readonly hover = signal<number | null>(null);
  protected readonly comment = signal('');
  protected readonly filled = computed(() => this.hover() ?? this.pending() ?? 0);
  protected readonly pendingLabel = computed(() => {
    const v = this.pending();
    return v ? this.levels[v - 1].label : '';
  });

  private readonly radios = viewChildren<ElementRef<HTMLInputElement>>('radio');
  private readonly redoBtn = viewChild<ElementRef<HTMLButtonElement>>('redoBtn');

  constructor() {
    effect(() => {
      this.postId();
      untracked(() => {
        this.pending.set(null);
        this.hover.set(null);
        this.comment.set('');
      });
    });
  }

  /** Permite al modal seleccionar un nivel con las teclas 1-5. */
  select(value: number): void {
    if (this.rating()) return;
    this.pending.set(value);
  }

  focusScale(): void {
    const index = (this.pending() ?? 1) - 1;
    this.radios()[index]?.nativeElement.focus({ preventScroll: true });
  }

  protected submit(): void {
    const value = this.pending();
    if (!value) return;
    this.rated.emit({ value, comment: this.comment().trim() });
    setTimeout(() => this.redoBtn()?.nativeElement.focus());
  }

  protected redo(): void {
    const previous = this.rating();
    if (!previous) return;
    this.cleared.emit();
    this.pending.set(previous.value);
    this.comment.set(previous.comment);
    setTimeout(() => this.focusScale());
  }

  protected onCommentKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    this.submit();
  }

  protected onCommentInput(event: Event): void {
    this.comment.set((event.target as HTMLInputElement).value);
  }
}
