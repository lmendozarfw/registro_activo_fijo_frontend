import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { stiCategory, stiCommand, stiRelativeTime, stiTypeLabel } from '../sti.models';
import { SistemasTeInformaService } from '../sti.service';

@Component({
  selector: 'sti-toast',
  standalone: true,
  templateUrl: './sti-toast.component.html',
  styleUrl: './sti-toast.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StiToastComponent {
  protected readonly sti = inject(SistemasTeInformaService);

  /** Tiempo que permanece visible tras dejar de pasar el cursor por encima. */
  readonly resumeDelay = input(6000);

  protected readonly tip = this.sti.tip;
  protected readonly ago = computed(() => {
    const tip = this.tip();
    return tip ? stiRelativeTime(tip.publicationDate) : '';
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

  protected readonly hovered = signal(false);
  private readonly interacted = signal(false);

  constructor() {
    effect(() => {
      this.tip();
      untracked(() => this.interacted.set(false));
    });

    effect((onCleanup) => {
      if (!this.sti.toastVisible() || this.hovered()) return;
      const delay = this.interacted() ? this.resumeDelay() : this.sti.toastDuration;
      const timer = setTimeout(() => this.sti.dismissToast(), delay);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected onEnter(): void {
    this.hovered.set(true);
    this.interacted.set(true);
  }
}
