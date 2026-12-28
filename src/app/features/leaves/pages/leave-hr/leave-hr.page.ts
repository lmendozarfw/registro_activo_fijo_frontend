import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { ToastService } from '../../../../core/services/toast.service';
import { resolveErrorDetails } from '../../../../core/utils/error.utils';
import { FormLabelComponent } from '../../../../shared/components/form-label/form-label.component';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { LeaveEmployeeOption, LeaveReason } from '../../models/leave.model';
import { LeaveService } from '../../services/leave.service';
import { toDateOnly, toTime } from '../../utils/leave.utils';

@Component({
  selector: 'app-leave-hr-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonModule, DatePickerModule, SelectModule, TextareaModule, FormLabelComponent, HeaderPageSectionComponent],
  templateUrl: './leave-hr.page.html',
})
export class LeaveHrPage implements OnInit {
  protected readonly reasons = signal<LeaveReason[]>([]);
  protected readonly employees = signal<LeaveEmployeeOption[]>([]);
  protected readonly saving = signal(false);
  protected readonly today = new Date();
  protected readonly form = new FormGroup({
    employeeId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    reasonId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    justification: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    permissionDate: new FormControl<Date | null>(new Date(), { validators: [Validators.required] }),
    departureTime: new FormControl<Date | null>(null),
    returnTime: new FormControl<Date | null>(null),
    emergency: new FormControl(false, { nonNullable: true }),
  });
  private readonly service = inject(LeaveService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setTitle('Permiso para personal');
    void this.load();
  }

  protected async save(): Promise<void> {
    const value = this.form.getRawValue();
    if (this.form.invalid || !value.permissionDate) {
      this.form.markAllAsTouched();
      return;
    }
    const reason = this.reasons().find((item) => item.id === value.reasonId);
    this.saving.set(true);
    try {
      const id = await firstValueFrom(this.service.createHr({
        employeeId: value.employeeId,
        reasonId: value.reasonId,
        justification: value.justification.trim(),
        permissionDate: toDateOnly(value.permissionDate),
        departureTime: reason?.kind === 'Vacation' || !value.departureTime ? null : toTime(value.departureTime),
        returnTime: reason?.kind === 'Vacation' || !value.returnTime ? null : toTime(value.returnTime),
        emergency: value.emergency,
      }));
      this.toast.success(value.emergency ? 'Permiso de emergencia autorizado' : 'Solicitud generada');
      await this.router.navigate(['/permisos/solicitudes', id]);
    } catch (error) {
      this.toast.error('No se pudo generar la solicitud', resolveErrorDetails(error).message);
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    this.reasons.set(await firstValueFrom(this.service.getReasons()));
    this.employees.set(await firstValueFrom(this.service.getEmployees()));
  }
}
