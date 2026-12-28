import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { SkeletonModule } from 'primeng/skeleton';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { ToastService } from '../../../../core/services/toast.service';
import { resolveErrorDetails } from '../../../../core/utils/error.utils';
import { LeaveGateItem } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';
import { formatTime, toDateOnly } from '../../utils/leave.utils';
import { PIcon } from '@primeicons/angular';

type MoveType = 'Exit' | 'Entry' | 'Tardiness';

@Component({
  selector: 'app-leave-gate-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FormsModule,
    ButtonModule,
    DatePickerModule,
    SkeletonModule,
    HeaderPageSectionComponent,
    PIcon,
  ],
  templateUrl: './leave-gate.page.html',
  styles: `
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }
    @keyframes pop {
      0% {
        transform: scale(0.6);
        opacity: 0;
      }
      60% {
        transform: scale(1.1);
      }
      100% {
        transform: scale(1);
        opacity: 1;
      }
    }
    @keyframes pulse {
      0% {
        box-shadow: 0 0 0 0 rgb(245 158 11 / 0.55);
      }
      70% {
        box-shadow: 0 0 0 8px rgb(245 158 11 / 0);
      }
      100% {
        box-shadow: 0 0 0 0 rgb(245 158 11 / 0);
      }
    }
    .rise {
      animation: rise 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
    }
    .pop {
      animation: pop 0.35s ease-out both;
    }
    .pulse-dot {
      animation: pulse 1.8s infinite;
    }
    @media (prefers-reduced-motion: reduce) {
      .rise,
      .pop,
      .pulse-dot {
        animation: none;
      }
    }
  `,
})
export class LeaveGatePage implements OnInit {
  protected readonly items = signal<LeaveGateItem[]>([]);
  protected readonly loading = signal(false);
  protected readonly busyKey = signal<string | null>(null);
  protected readonly openLog = signal<Set<string>>(new Set());
  protected readonly formatTime = formatTime;
  protected readonly skeletons = [1, 2];
  protected date = new Date();

  private readonly service = inject(LeaveService);
  private readonly toast = inject(ToastService);
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setTitle('Control de entradas y salidas');
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.items.set(await firstValueFrom(this.service.getGate(toDateOnly(this.date))));
    } catch (error) {
      this.toast.error('No se pudo consultar el control', resolveErrorDetails(error).message);
    } finally {
      this.loading.set(false);
    }
  }

  protected async move(id: string, employeeId: string, type: MoveType): Promise<void> {
    if (this.busyKey()) return;
    this.busyKey.set(`${id}|${employeeId}|${type}`);
    try {
      await firstValueFrom(this.service.registerMovement(id, employeeId, type));
      this.toast.success('Movimiento registrado');
      await this.load();
    } catch (error) {
      this.toast.error('No se pudo registrar', resolveErrorDetails(error).message);
    } finally {
      this.busyKey.set(null);
    }
  }

  protected isBusy(id: string, employeeId: string, type: MoveType): boolean {
    return this.busyKey() === `${id}|${employeeId}|${type}`;
  }

  protected isLogOpen(id: string): boolean {
    return this.openLog().has(id);
  }

  protected toggleLog(id: string): void {
    this.openLog.update((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /** Estado actual según el último movimiento de salida/entrada. */
  protected status(item: LeaveGateItem, employeeId: string): 'pending' | 'out' | 'back' {
    const last = item.movements
      .filter((m) => m.employeeId === employeeId && (m.type === 'Exit' || m.type === 'Entry'))
      .at(-1);
    if (!last) return 'pending';
    return last.type === 'Exit' ? 'out' : 'back';
  }

  protected hasTardiness(item: LeaveGateItem, employeeId: string): boolean {
    return item.movements.some((m) => m.employeeId === employeeId && m.type === 'Tardiness');
  }

  protected initials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }

  protected progress(item: LeaveGateItem): number {
    const total = item.members.length || 1;
    const back = item.members.filter((m) => this.status(item, m.employeeId) === 'back').length;
    return Math.round((back / total) * 100);
  }
}
