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
import { formatDate, toTime } from '../../utils/leave.utils';
import { PIcon } from '@primeicons/angular';

@Component({
  selector: 'app-leave-operator-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    DatePickerModule,
    SelectModule,
    TextareaModule,
    FormLabelComponent,
    HeaderPageSectionComponent,
    PIcon,
  ],
  templateUrl: './leave-operator.page.html',
})
export class LeaveOperatorPage implements OnInit {
  protected readonly reasons = signal<LeaveReason[]>([]);
  protected readonly team = signal<LeaveEmployeeOption[]>([]);
  protected readonly saving = signal(false);
  protected readonly todayLabel = formatDate(new Date().toISOString());
  protected readonly form = new FormGroup({
    operatorEmployeeId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    reasonId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    justification: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    departureTime: new FormControl<Date | null>(null),
    returnTime: new FormControl<Date | null>(null),
  });
  private readonly service = inject(LeaveService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setTitle('Permiso de operadores');
    void this.load();
  }

  protected async save(): Promise<void> {
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    if (this.form.invalid) return;
    this.saving.set(true);
    try {
      const id = await firstValueFrom(
        this.service.createOperator({
          operatorEmployeeId: value.operatorEmployeeId,
          reasonId: value.reasonId,
          justification: value.justification.trim(),
          departureTime: value.departureTime ? toTime(value.departureTime) : null,
          returnTime: value.returnTime ? toTime(value.returnTime) : null,
        }),
      );
      this.toast.success('Permiso de operador enviado');
      await this.router.navigate(['/permisos/solicitudes', id]);
    } catch (error) {
      this.toast.error('No se pudo generar la solicitud', resolveErrorDetails(error).message);
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    this.reasons.set(await firstValueFrom(this.service.getReasons()));
    this.team.set(await firstValueFrom(this.service.getTeam(true)));
  }
}
