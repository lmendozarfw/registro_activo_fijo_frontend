import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../../../core/services/toast.service';
import { resolveErrorDetails } from '../../../core/utils/error.utils';
import { LeaveDetail, LeaveListItem, LeaveReason, CreatePersonalLeaveRequest } from '../models/leave.model';
import { LeaveService } from '../services/leave.service';

@Injectable({ providedIn: 'root' })
export class LeaveStore {
  private readonly service = inject(LeaveService);
  private readonly toast = inject(ToastService);

  readonly reasons = signal<LeaveReason[]>([]);
  readonly mine = signal<LeaveListItem[]>([]);
  readonly detail = signal<LeaveDetail | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  async loadReasons(): Promise<void> {
    this.loading.set(true);
    try {
      this.reasons.set(await firstValueFrom(this.service.getReasons()));
      this.error.set(null);
    } catch (error) {
      this.notify(error, 'No se pudieron cargar los motivos');
    } finally {
      this.loading.set(false);
    }
  }

  async loadMine(): Promise<void> {
    this.loading.set(true);
    try {
      this.mine.set(await firstValueFrom(this.service.getMine()));
      this.error.set(null);
    } catch (error) {
      this.notify(error, 'No se pudieron cargar tus solicitudes');
    } finally {
      this.loading.set(false);
    }
  }

  async loadDetail(id: string): Promise<void> {
    this.loading.set(true);
    this.detail.set(null);
    try {
      this.detail.set(await firstValueFrom(this.service.getDetail(id)));
      this.error.set(null);
    } catch (error) {
      this.notify(error, 'No se pudo cargar la solicitud');
    } finally {
      this.loading.set(false);
    }
  }

  async decide(
    id: string,
    approve: boolean,
    comment: string,
    keptEmployeeIds: string[] | null,
    emergency = false,
  ): Promise<boolean> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.service.decide(id, { approve, comment: comment.trim() || null, keptEmployeeIds }, emergency));
      this.toast.success(approve || emergency ? 'Solicitud autorizada' : 'Solicitud denegada');
      await this.loadDetail(id);
      return true;
    } catch (error) {
      this.notify(error, 'No se pudo registrar la decisión');
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async create(data: CreatePersonalLeaveRequest): Promise<string | null> {
    this.saving.set(true);
    try {
      const id = await firstValueFrom(this.service.create(data));
      this.toast.success('Solicitud enviada', 'Quedó pendiente de autorización.');
      return id;
    } catch (error) {
      this.notify(error, 'No se pudo enviar la solicitud');
      return null;
    } finally {
      this.saving.set(false);
    }
  }

  private notify(error: unknown, fallback: string): void {
    const details = resolveErrorDetails(error, fallback);
    const message = error instanceof HttpErrorResponse ? details.message : fallback;
    this.error.set(message);
    this.toast.error(fallback, details.errors[0] ?? message);
  }
}
