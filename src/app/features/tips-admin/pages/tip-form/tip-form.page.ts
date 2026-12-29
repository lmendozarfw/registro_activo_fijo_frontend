import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { EditorModule } from 'primeng/editor';
import { InputText } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { PageHeaderService } from '../../../../core/services/page-header.service';
import { isRichTextEmpty } from '../../../news/utils/news.utils';
import { FormLabelComponent } from '../../../../shared/components/form-label/form-label.component';
import { SaveTipRequest } from '../../models/tip-admin.model';
import { TipsAdminStore } from '../../stores/tips-admin.store';

function richTextRequired(control: AbstractControl<string | null>): ValidationErrors | null {
  return isRichTextEmpty(control.value) ? { required: true } : null;
}

interface CategoryOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-tip-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ButtonModule, DatePickerModule, EditorModule, InputText, SelectModule, TextareaModule, ToggleSwitchModule, FormLabelComponent],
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

  protected readonly categories: CategoryOption[] = [
    { label: '¿Sabías qué?', value: 'sabias' },
    { label: 'Seguridad', value: 'seguridad' },
    { label: 'Recomendación', value: 'recomendacion' },
    { label: 'Tutorial', value: 'tutorial' },
  ];

  protected readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(150)] }),
    excerpt: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(220)] }),
    category: new FormControl('sabias', { nonNullable: true, validators: [Validators.required] }),
    content: new FormControl('', { nonNullable: true, validators: [richTextRequired] }),
    publishAt: new FormControl<Date | null>(new Date(), { validators: [Validators.required] }),
    expiresAt: new FormControl<Date | null>(null),
    active: new FormControl(true, { nonNullable: true }),
    sendEmail: new FormControl(false, { nonNullable: true }),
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

  protected async load(id: string): Promise<void> {
    await this.store.loadDetail(id);
    const detail = this.store.detail();
    if (!detail || detail.id !== id) return;
    this.form.patchValue({
      title: detail.title,
      excerpt: detail.excerpt,
      category: detail.category,
      content: detail.content,
      publishAt: new Date(detail.publishAt),
      expiresAt: detail.expiresAt ? new Date(detail.expiresAt) : null,
      active: detail.active,
      sendEmail: detail.sendEmail,
    });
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
    const category = this.categories.find((item) => item.value === value.category);
    const payload: SaveTipRequest = {
      title: value.title.trim(),
      excerpt: value.excerpt.trim(),
      category: value.category,
      categoryLabel: category?.label ?? 'Consejo',
      content: value.content.trim(),
      publishAt: (value.publishAt ?? new Date()).toISOString(),
      expiresAt: value.expiresAt ? value.expiresAt.toISOString() : null,
      audience: value.sendEmail ? 'landing_and_email' : 'landing',
      sendEmail: value.sendEmail,
      active: value.active,
    };

    const id = this.tipId();
    const ok = id ? await this.store.update(id, payload) : !!(await this.store.create(payload));
    if (ok) this.cancel();
  }
}
