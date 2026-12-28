import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputText } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { PIcon } from '@primeicons/angular';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { FormLabelComponent } from '../../../../shared/components/form-label/form-label.component';
import { HeaderPageSectionComponent } from '../../../../shared/components/header-page-section/header-page-section.component';
import { AuthStore } from '../../../auth/stores/auth.store';
import { LeaveStore } from '../../stores/leave.store';
import { toDateOnly, toTime } from '../../utils/leave.utils';

@Component({
  selector: 'app-leave-request-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    DatePickerModule,
    InputText,
    SelectModule,
    TextareaModule,
    FormLabelComponent,
    HeaderPageSectionComponent,
    PIcon,
  ],
  templateUrl: './leave-request.page.html',
})
export class LeaveRequestPage implements OnInit {
  protected readonly store = inject(LeaveStore);
  protected readonly authStore = inject(AuthStore);
  protected readonly submitted = signal(false);
  protected readonly today = new Date();
  private readonly router = inject(Router);
  private readonly pageHeader = inject(PageHeaderService);

  protected readonly form = new FormGroup({
    reasonId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    justification: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(1000)],
    }),
    permissionDate: new FormControl<Date | null>(null, { validators: [Validators.required] }),
    departureTime: new FormControl<Date | null>(null),
    returnTime: new FormControl<Date | null>(null),
  });

  protected readonly selectedKind = computed(() => {
    const reasonId = this.reasonId();
    return this.store.reasons().find((reason) => reason.id === reasonId)?.kind ?? null;
  });

  private readonly reasonId = signal('');

  protected readonly employeeName = computed(() => this.authStore.user()?.fullName ?? '');
  protected readonly requiresSchedule = computed(() => this.selectedKind() !== 'Vacation');

  ngOnInit(): void {
    this.pageHeader.setTitle('Solicitud de permiso');
    void this.store.loadReasons();
    this.form.controls.reasonId.valueChanges.subscribe((value) => this.reasonId.set(value));
  }

  protected showError(control: FormControl): boolean {
    return control.invalid && (control.touched || this.submitted());
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.store.saving()) return;

    const value = this.form.getRawValue();
    const kind = this.store.reasons().find((reason) => reason.id === value.reasonId)?.kind;
    if (!value.permissionDate || !kind) return;

    if (kind !== 'Vacation' && (!value.departureTime || !value.returnTime)) {
      this.form.controls.departureTime.setErrors({ required: true });
      this.form.controls.returnTime.setErrors({ required: true });
      return;
    }

    const id = await this.store.create({
      reasonId: value.reasonId,
      justification: value.justification.trim(),
      permissionDate: toDateOnly(value.permissionDate),
      departureTime: kind === 'Vacation' || !value.departureTime ? null : toTime(value.departureTime),
      returnTime: kind === 'Vacation' || !value.returnTime ? null : toTime(value.returnTime),
    });

    if (id) {
      await this.router.navigate(['/permisos/solicitudes', id]);
    }
  }

  protected cancel(): void {
    void this.router.navigate(['/permisos/solicitudes']);
  }
}
