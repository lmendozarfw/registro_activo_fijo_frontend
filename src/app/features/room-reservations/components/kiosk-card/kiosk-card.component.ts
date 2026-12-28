import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PIcon } from '@primeicons/angular/p-icon';
import { ButtonDirective } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { MultimediaKiosk } from '../../models/room-reservations.model';

@Component({
  selector: 'app-kiosk-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, PIcon, ButtonDirective, TooltipModule],
  template: `
    <article class="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white">
      <div class="h-1.5 w-full" [style.background]="accentColor()"></div>

      <div class="flex flex-1 flex-col p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-start gap-3">
            <span
              class="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl"
              [style.background]="softColor()"
              [style.color]="accentColor()"
            >
              <svg [pIcon]="'desktop'" [size]="18"></svg>
            </span>
            <div class="min-w-0">
              <h3 class="truncate text-sm font-semibold text-neutral-900">{{ kiosk().name }}</h3>
              <p class="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500">
                <svg [pIcon]="'video'" [size]="12" class="shrink-0"></svg>
                <span class="truncate">Kiosco multimedia</span>
              </p>
            </div>
          </div>

          <span
            class="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold"
            [class.bg-emerald-50]="kiosk().active"
            [class.text-emerald-700]="kiosk().active"
            [class.bg-neutral-100]="!kiosk().active"
            [class.text-neutral-500]="!kiosk().active"
          >
            <span class="size-1.5 rounded-full" [class.bg-emerald-500]="kiosk().active" [class.bg-neutral-400]="!kiosk().active"></span>
            {{ statusLabel() }}
          </span>
        </div>

        <p class="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-neutral-600">
          {{ kiosk().description || 'Sin descripción.' }}
        </p>

        <div class="mt-4 grid grid-cols-2 gap-2">
          <div class="rounded-lg bg-neutral-50 px-3 py-2">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Asistentes</p>
            <p class="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-neutral-800">
              <svg [pIcon]="'users'" [size]="13" class="text-neutral-400"></svg>
              Sin límite
            </p>
          </div>
          <div class="rounded-lg bg-neutral-50 px-3 py-2">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Reservaciones</p>
            <p class="mt-0.5 flex items-center gap-1.5 text-sm font-medium" [class.text-emerald-700]="kiosk().allowsReservations" [class.text-neutral-500]="!kiosk().allowsReservations">
              <svg [pIcon]="kiosk().allowsReservations ? 'check-circle' : 'ban'" [size]="13"></svg>
              {{ reservationsLabel() }}
            </p>
          </div>
        </div>

        <div class="mt-4 flex items-center justify-between gap-3 border-t border-neutral-100 pt-3">
          <p class="text-xs text-neutral-400">Creado {{ kiosk().createdAt | date: 'dd MMM yyyy' }}</p>
          <div class="flex items-center gap-1">
            <button
              pButton
              type="button"
              severity="secondary"
              text
              pTooltip="Editar"
              aria-label="Editar kiosco"
              (click)="edit.emit(kiosk())"
            >
              <svg [pIcon]="'pencil'" [size]="15"></svg>
            </button>
            <button
              pButton
              type="button"
              [severity]="kiosk().active ? 'danger' : 'success'"
              text
              [pTooltip]="toggleLabel()"
              [attr.aria-label]="toggleLabel()"
              (click)="toggleStatus.emit(kiosk())"
            >
              <svg [pIcon]="kiosk().active ? 'ban' : 'check'" [size]="15"></svg>
            </button>
          </div>
        </div>
      </div>
    </article>
  `,
})
export class KioskCardComponent {
  readonly kiosk = input.required<MultimediaKiosk>();
  readonly edit = output<MultimediaKiosk>();
  readonly toggleStatus = output<MultimediaKiosk>();

  protected readonly accentColor = computed(() => this.kiosk().color || '#7c3aed');
  protected readonly softColor = computed(() => this.toSoftColor(this.accentColor()));
  protected readonly statusLabel = computed(() => (this.kiosk().active ? 'Activo' : 'Inactivo'));
  protected readonly reservationsLabel = computed(() => (this.kiosk().allowsReservations ? 'Permitidas' : 'No permitidas'));
  protected readonly toggleLabel = computed(() => (this.kiosk().active ? 'Desactivar' : 'Activar'));

  private toSoftColor(hex: string): string {
    const normalized = hex.replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return '#f5f3ff';
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    const mix = (channel: number) => Math.round(channel + (255 - channel) * 0.88);
    return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
  }
}
