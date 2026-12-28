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
import { PIcon } from '@primeicons/angular';

@Component({
  selector: 'app-leave-group-page',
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
  templateUrl: './leave-group.page.html',
})
export class LeaveGroupPage implements OnInit {
  protected readonly reasons = signal<LeaveReason[]>([]);
  protected readonly team = signal<LeaveEmployeeOption[]>([]);
  protected readonly selected = signal<string[]>([]);
  protected readonly saving = signal(false);
  protected readonly today = new Date();
  protected readonly form = new FormGroup({
    reasonId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    justification: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    permissionDate: new FormControl<Date | null>(null, { validators: [Validators.required] }),
    departureTime: new FormControl<Date | null>(null),
    returnTime: new FormControl<Date | null>(null),
    requiresDirector: new FormControl(false, { nonNullable: true }),
  });
  private readonly service = inject(LeaveService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setTitle('Permiso grupal');
    void this.load();
  }

  protected toggle(id: string, checked: boolean): void {
    this.selected.update((current) =>
      checked ? [...current, id] : current.filter((item) => item !== id),
    );
  }

  protected async save(): Promise<void> {
    this.form.markAllAsTouched();
    const value = this.form.getRawValue();
    if (this.form.invalid || !value.permissionDate || this.selected().length === 0) {
      this.toast.warning(
        'Completa el permiso',
        'Selecciona el motivo, la fecha y al menos un empleado.',
      );
      return;
    }
    const reason = this.reasons().find((item) => item.id === value.reasonId);
    this.saving.set(true);
    try {
      const id = await firstValueFrom(
        this.service.createGroup({
          reasonId: value.reasonId,
          justification: value.justification.trim(),
          permissionDate: toDateOnly(value.permissionDate),
          departureTime:
            reason?.kind === 'Vacation' || !value.departureTime
              ? null
              : toTime(value.departureTime),
          returnTime:
            reason?.kind === 'Vacation' || !value.returnTime ? null : toTime(value.returnTime),
          employeeIds: this.selected(),
          requiresDirectorApproval: value.requiresDirector,
        }),
      );
      this.toast.success('Solicitud grupal enviada');
      await this.router.navigate(['/permisos/solicitudes', id]);
    } catch (error) {
      this.toast.error('No se pudo enviar el permiso', resolveErrorDetails(error).message);
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    const [reasons, team] = await Promise.all([
      firstValueFrom(this.service.getReasons()),
      firstValueFrom(this.service.getTeam(false)),
    ]);
    this.reasons.set(reasons);
    this.team.set(team);
  }
}
