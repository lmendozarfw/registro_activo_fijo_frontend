import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { STI_CONFIG, StiPost, StiRating } from './sti.models';

@Injectable({ providedIn: 'root' })
export class SistemasTeInformaService {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly config = inject(STI_CONFIG, { optional: true }) ?? {};

  readonly posts = signal<StiPost[]>([]);
  readonly currentIndex = signal(0);
  readonly current = computed<StiPost | null>(() => this.posts()[this.currentIndex()] ?? null);
  readonly hasPrev = computed(() => this.currentIndex() > 0);
  readonly hasNext = computed(() => this.currentIndex() < this.posts().length - 1);

  readonly toastVisible = signal(false);
  readonly modalOpen = signal(false);
  readonly ratings = signal<Record<string, StiRating>>({});

  readonly toastDuration = this.config.toastDuration ?? 14000;

  setPosts(posts: StiPost[]): void {
    this.posts.set(posts);
    this.currentIndex.set(0);
  }

  /** Carga los comunicados desde `postsUrl` y muestra el toast del más reciente. */
  load(): void {
    if (!this.http || !this.config.postsUrl) return;
    this.http.get<StiPost[]>(this.config.postsUrl).subscribe({
      next: (posts) => {
        this.setPosts(posts);
        if (posts.length) this.notify(0);
      },
      error: (err) => console.error('[sti] No se pudieron cargar los comunicados', err),
    });
  }

  notify(index = 0): void {
    if (!this.posts()[index]) return;
    this.currentIndex.set(index);
    this.toastVisible.set(false);
    if (typeof requestAnimationFrame === 'undefined') {
      this.toastVisible.set(true);
      return;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => this.toastVisible.set(true)));
  }

  dismissToast(): void {
    this.toastVisible.set(false);
  }

  open(index = this.currentIndex()): void {
    this.currentIndex.set(index);
    this.toastVisible.set(false);
    this.modalOpen.set(true);
  }

  close(): void {
    this.modalOpen.set(false);
  }

  prev(): void {
    if (this.hasPrev()) this.currentIndex.update((i) => i - 1);
  }

  next(): void {
    if (this.hasNext()) this.currentIndex.update((i) => i + 1);
  }

  rate(postId: string, rating: StiRating): void {
    this.ratings.update((all) => ({ ...all, [postId]: rating }));
    if (!this.http || !this.config.feedbackUrl) return;
    this.http.post(this.config.feedbackUrl, { postId, ...rating }).subscribe({
      error: (err) => console.error('[sti] No se pudo registrar la calificación', err),
    });
  }

  clearRating(postId: string): void {
    this.ratings.update(({ [postId]: _removed, ...rest }) => rest);
  }
}
