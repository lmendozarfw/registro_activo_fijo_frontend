import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation,
  computed, effect, inject, untracked, viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { StiRatingComponent } from '../rating/sti-rating.component';
import { stiCategory, stiCommand, stiFormatDate, stiTypeLabel } from '../sti.models';
import { SistemasTeInformaService } from '../sti.service';

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), textarea, [tabindex="0"]';

@Component({
  selector: 'sti-modal',
  standalone: true,
  imports: [StiRatingComponent],
  templateUrl: './sti-modal.component.html',
  styleUrl: './sti-modal.component.scss',
  // El HTML enriquecido llega por [innerHTML]; sin encapsulación sus estilos pueden aplicarse.
  // Todos los selectores están anidados bajo `sti-modal` para no filtrarse al resto de la intranet.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.open]': 'sti.modalOpen()',
    '[attr.data-cat]': 'category()',
    '[attr.aria-hidden]': 'sti.modalOpen() ? null : "true"',
    '(mousedown)': 'onBackdrop($event)',
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class StiModalComponent {
  protected readonly sti = inject(SistemasTeInformaService);
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly tip = this.sti.tip;
  protected readonly date = computed(() => {
    const tip = this.tip();
    return tip ? stiFormatDate(tip.publicationDate) : '';
  });
  protected readonly category = computed(() => {
    const tip = this.tip();
    return tip ? stiCategory(tip.type) : '';
  });
  protected readonly typeLabel = computed(() => {
    const tip = this.tip();
    return tip ? stiTypeLabel(tip.type) : '';
  });
  protected readonly command = computed(() => {
    const tip = this.tip();
    return tip ? stiCommand(tip) : '';
  });
  protected readonly ratings = computed(() => this.tip()?.ratings ?? []);

  private readonly term = viewChild<ElementRef<HTMLElement>>('term');
  private readonly body = viewChild<ElementRef<HTMLElement>>('body');
  private readonly closeBtn = viewChild<ElementRef<HTMLButtonElement>>('closeBtn');

  private lastFocus: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const open = this.sti.modalOpen();
      untracked(() => (open ? this.onOpen() : this.onClose()));
    });

    effect(() => {
      this.tip();
      untracked(() => setTimeout(() => this.scrollToTop()));
    });

    inject(DestroyRef).onDestroy(() => (this.doc.body.style.overflow = ''));
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.host.nativeElement) this.sti.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.sti.modalOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.sti.close();
    } else if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  }

  private trapFocus(event: KeyboardEvent): void {
    const term = this.term()?.nativeElement;
    if (!term) return;
    const items = Array.from(term.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && this.doc.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && this.doc.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private scrollToTop(): void {
    const body = this.body()?.nativeElement;
    if (body) body.scrollTop = 0;
  }

  private onOpen(): void {
    this.lastFocus = this.doc.activeElement as HTMLElement | null;
    this.doc.body.style.overflow = 'hidden';
    setTimeout(() => {
      this.scrollToTop();
      this.closeBtn()?.nativeElement.focus();
    }, 50);
  }

  private onClose(): void {
    this.doc.body.style.overflow = '';
    this.lastFocus?.focus?.();
    this.lastFocus = null;
  }
}
