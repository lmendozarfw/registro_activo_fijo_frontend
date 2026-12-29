import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { EditorModule } from 'primeng/editor';
import { InputText } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { FormLabelComponent } from '../../../../shared/components/form-label/form-label.component';
import { fromUtcIso, isRichTextEmpty, toUtcIso } from '../../../news/utils/news.utils';
import { TipTypeEnum } from '../../enums';
import { SaveTipRequest } from '../../models/tip-admin.model';
import { TipsAdminStore } from '../../stores/tips-admin.store';
import { TIP_TYPE_OPTIONS } from '../../utils/tip.utils';

function richTextRequired(control: AbstractControl<string | null>): ValidationErrors | null {
  return isRichTextEmpty(control.value) ? { required: true } : null;
}

@Component({
  selector: 'app-tip-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    DatePickerModule,
    EditorModule,
    InputText,
    SelectModule,
    TextareaModule,
    ToggleSwitchModule,
    FormLabelComponent,
  ],
  templateUrl: './tip-form.page.html',
})
export class TipFormPage implements OnInit {
  protected readonly store = inject(TipsAdminStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly pageHeader = inject(PageHeaderService);

  protected readonly tipId = signal<string | null>(null);
  protected readonly isEditing = computed(() => !!this.tipId());
  protected readonly submitted = signal(false);
  protected readonly typeOptions = TIP_TYPE_OPTIONS;

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(200)],
    }),
    resume: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(500)],
    }),
    type: new FormControl(TipTypeEnum.DID_YOU_KNOW, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [richTextRequired],
    }),
    publicationDate: new FormControl<Date | null>(new Date(), {
      validators: [Validators.required],
    }),
    showOnLandingPage: new FormControl(true, { nonNullable: true }),
    sendViaEmail: new FormControl(false, { nonNullable: true }),
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.store.clearDetail();
      this.pageHeader.setTitle('Nuevo consejo');
      return;
    }

    this.tipId.set(id);
    this.pageHeader.setTitle('Editar consejo');
    void this.load(id);
  }

  protected retryLoad(): void {
    const id = this.tipId();
    if (id) void this.load(id, true);
  }

  protected cancel(): void {
    void this.router.navigate(['/app/consejos']);
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const publicationDate = toUtcIso(value.publicationDate);
    if (!publicationDate) {
      this.form.markAllAsTouched();
      return;
    }

    const request: SaveTipRequest = {
      title: value.title.trim(),
      resume: value.resume.trim(),
      type: value.type,
      message: value.message,
      publicationDate,
      showOnLandingPage: value.showOnLandingPage,
      sendViaEmail: value.sendViaEmail,
    };

    const id = this.tipId();
    const ok = id ? await this.store.update(id, request) : !!(await this.store.create(request));
    if (ok) this.cancel();
  }

  private async load(id: string, force = false): Promise<void> {
    await this.store.loadDetail(id, force);
    const detail = this.store.detail();
    if (detail?.id !== id) return;

    this.form.reset({
      title: detail.title,
      resume: detail.resume,
      type: detail.type,
      message: detail.message,
      publicationDate: fromUtcIso(detail.publicationDate),
      showOnLandingPage: detail.showOnLandingPage,
      sendViaEmail: detail.sendViaEmail,
    });
  }
}
