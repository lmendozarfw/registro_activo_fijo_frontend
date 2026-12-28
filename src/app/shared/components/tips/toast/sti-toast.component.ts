import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { stiRelativeTime } from '../sti.models';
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

  protected readonly post = this.sti.current;
  protected readonly ago = computed(() => {
    const p = this.post();
    return p ? stiRelativeTime(p.publishedAt) : '';
  });

  protected readonly hovered = signal(false);
  private readonly interacted = signal(false);

  constructor() {
    effect(() => {
      this.post();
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
