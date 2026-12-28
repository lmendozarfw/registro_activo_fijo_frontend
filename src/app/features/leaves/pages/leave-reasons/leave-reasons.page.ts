import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { InputText } from 'primeng/inputtext';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { ToastService } from '../../../../core/services/toast.service';
import { resolveErrorDetails } from '../../../../core/utils/error.utils';
import { FormLabelComponent } from '../../../../shared/components/form-label/form-label.component';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { LeaveKind, LeaveReason } from '../../models/leave.model';
import { leaveKindLabel } from '../../utils/leave.utils';
import { LeaveService } from '../../services/leave.service';

@Component({
  selector: 'app-leave-reasons-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonModule, SelectModule, InputText, FormLabelComponent, HeaderPageSectionComponent],
  templateUrl: './leave-reasons.page.html',
})
export class LeaveReasonsPage implements OnInit {
  protected readonly reasons = signal<LeaveReason[]>([]);
  protected readonly kindLabel = leaveKindLabel;
  protected readonly kinds = [
    { label: 'Salida anticipada', value: 'EarlyDeparture' },
    { label: 'Salida por hora', value: 'HourlyExit' },
    { label: 'Entrada tarde', value: 'LateArrival' },
    { label: 'Vacaciones', value: 'Vacation' },
    { label: 'Trámite o urgencia', value: 'Errand' },
  ];
  protected readonly form = new FormGroup({
    id: new FormControl<string | null>(null),
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    kind: new FormControl<LeaveKind>('EarlyDeparture', { nonNullable: true, validators: [Validators.required] }),
    active: new FormControl(true, { nonNullable: true }),
  });
  private readonly service = inject(LeaveService);
  private readonly toast = inject(ToastService);
  private readonly pageHeader = inject(PageHeaderService);

  ngOnInit(): void {
    this.pageHeader.setTitle('Motivos de permiso');
    void this.load();
  }

  protected edit(reason: LeaveReason): void {
    this.form.setValue({ id: reason.id, name: reason.name, kind: reason.kind, active: reason.active });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    try {
      await firstValueFrom(this.service.saveReason(value));
      this.toast.success('Motivo guardado');
      this.form.reset({ id: null, name: '', kind: 'EarlyDeparture', active: true });
      await this.load();
    } catch (error) {
      this.toast.error('No se pudo guardar', resolveErrorDetails(error).message);
    }
  }

  private async load(): Promise<void> {
    this.reasons.set(await firstValueFrom(this.service.getCatalog()));
  }
}
