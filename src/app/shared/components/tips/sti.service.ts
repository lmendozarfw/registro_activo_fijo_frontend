import { Injectable, OnDestroy, computed, signal } from '@angular/core';
import { StiTip } from './sti.models';

const TOAST_TRANSITION_MS = 280;

@Injectable({ providedIn: 'root' })
export class SistemasTeInformaService implements OnDestroy {
  readonly tip = signal<StiTip | null>(null);
  readonly toastVisible = signal(false);
  readonly modalOpen = signal(false);

  readonly toastDuration = 14000;

  private readonly queue = signal<StiTip[]>([]);
  readonly pendingCount = computed(() => this.queue().length);

  private transitionTimer: ReturnType<typeof setTimeout> | null = null;
  private revealFrame: number | null = null;
  private presenting = false;

  showTip(tip: StiTip): void {
    this.queue.update((items) => [...items, tip]);
    this.pump();
  }

  notify(): void {
    if (this.toastVisible() || this.modalOpen() || this.transitionTimer || this.presenting || !this.tip()) {
      return;
    }
    this.reveal();
  }

  dismissToast(): void {
    if (!this.toastVisible()) return;
    this.presenting = false;
    this.toastVisible.set(false);
    this.scheduleNext();
  }

  open(): void {
    this.presenting = false;
    this.toastVisible.set(false);
    this.modalOpen.set(true);
  }

  openTip(tip: StiTip): void {
    if (this.transitionTimer !== null) {
      clearTimeout(this.transitionTimer);
      this.transitionTimer = null;
    }
    this.queue.set([]);
    this.tip.set(tip);
    this.open();
  }

  close(): void {
    this.modalOpen.set(false);
    this.scheduleNext();
  }

  ngOnDestroy(): void {
    if (this.transitionTimer !== null) clearTimeout(this.transitionTimer);
    if (this.revealFrame !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.revealFrame);
    }
  }

  private pump(): void {
    if (
      this.toastVisible() ||
      this.modalOpen() ||
      this.transitionTimer ||
      this.presenting ||
      this.queue().length === 0
    ) {
      return;
    }
    const [next, ...rest] = this.queue();
    this.queue.set(rest);
    this.tip.set(next);
    this.presenting = true;
    this.reveal();
  }

  private reveal(): void {
    this.toastVisible.set(false);
    if (typeof requestAnimationFrame === 'undefined') {
      this.presenting = false;
      this.toastVisible.set(true);
      return;
    }
    this.revealFrame = requestAnimationFrame(() => {
      this.revealFrame = requestAnimationFrame(() => {
        this.revealFrame = null;
        this.presenting = false;
        if (!this.modalOpen()) this.toastVisible.set(true);
      });
    });
  }

  private scheduleNext(): void {
    if (this.transitionTimer !== null || this.modalOpen() || this.queue().length === 0) return;
    this.transitionTimer = setTimeout(() => {
      this.transitionTimer = null;
      this.pump();
    }, TOAST_TRANSITION_MS);
  }
}
