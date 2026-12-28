import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PIcon } from '@primeicons/angular';
import { ConfirmationService } from 'primeng/api';
import { ButtonDirective } from 'primeng/button';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { InputText } from 'primeng/inputtext';
import { InputColorModule } from 'primeng/inputcolor';
import { PopoverModule } from 'primeng/popover';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchChangeEvent, ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { FormLabelComponent } from '../../../../shared/components/form-label/form-label.component';
import { MultimediaKiosk, MultimediaKioskRequest } from '../../models/room-reservations.model';

@Component({
  selector: 'app-kiosk-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ButtonDirective,
    InputText,
    TextareaModule,
    ToggleSwitchModule,
    FormDialogComponent,
    FormLabelComponent,
    PopoverModule,
    InputColorModule,
    PIcon,
    ConfirmDialog,
  ],
  providers: [ConfirmationService],
  template: `
    <app-form-dialog [(visible)]="visible" [header]="title()" width="38rem">
      <form [formGroup]="form" class="flex flex-col gap-4" (ngSubmit)="submit()">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-1.5 sm:col-span-2 md:col-span-1">
            <app-form-label required>Nombre</app-form-label>
            <input
              pInputText
              formControlName="name"
              class="w-full"
              placeholder="Ej. Kiosco Lobby"
              [invalid]="nameInvalid"
            />
            @if (nameInvalid) {
              <span class="text-xs text-rose-600">El nombre es requerido.</span>
            }
          </div>
          <div class="flex flex-col gap-1.5 sm:col-span-2 md:col-span-1">
            <app-form-label required>Color</app-form-label>
            <div class="flex items-center gap-3 rounded-lg border border-neutral-200 px-1 py-1">
              <p-inputcolor formControlName="color" format="hexa">
                <p-inputcolor-swatch (click)="op.toggle($event)" style="cursor: pointer" class="w-[28px]! h-[28px]!">
                  <p-inputcolor-transparency-grid />
                  <p-inputcolor-swatch-background />
                </p-inputcolor-swatch>
                <p-popover #op>
                  <div class="w-72 p-3 space-y-3">
                    <p-inputcolor-area>
                      <p-inputcolor-area-background />
                      <p-inputcolor-area-handle />
                    </p-inputcolor-area>
                    <p-inputcolor-slider>
                      <p-inputcolor-transparency-grid />
                      <p-inputcolor-slider-track />
                      <p-inputcolor-slider-handle />
                    </p-inputcolor-slider>
                    <div class="flex items-center gap-2">
                      <input pInputColorInput channel="hex" class="flex-1" />
                      <p-inputcolor-eyedropper [iconOnly]="true" [outlined]="true" severity="secondary">
                        <svg pIcon="eye-dropper" />
                      </p-inputcolor-eyedropper>
                    </div>
                  </div>
                </p-popover>
              </p-inputcolor>
              <span class="text-sm font-medium text-neutral-700">{{ colorPreview }}</span>
            </div>
          </div>

          <div class="flex flex-col gap-1.5 sm:col-span-2">
            <app-form-label>Descripción</app-form-label>
            <textarea
              pTextarea
              formControlName="description"
              rows="3"
              maxlength="500"
              class="w-full resize-none"
              placeholder="Describe el equipo o uso del kiosco multimedia"
            ></textarea>
          </div>

          <div class="col-span-2 gap-3 rounded-lg border border-neutral-200 px-3 py-2 md:col-span-1">
            <label class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-neutral-700">Activo</span>
              <p-toggleswitch formControlName="active" (onChange)="onActiveToggle($event)" />
            </label>
          </div>
          <div class="col-span-2 gap-3 rounded-lg border border-neutral-200 px-3 py-2 md:col-span-1">
            <label class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-neutral-700">Permite reservar</span>
              <p-toggleswitch formControlName="allowsReservations" />
            </label>
          </div>
        </div>
      </form>

      <div dialog-footer class="flex justify-end gap-2">
        <button pButton type="button" severity="secondary" (click)="close()">Cancelar</button>
        <button pButton type="button" [disabled]="saving()" (click)="submit()">
          {{ submitLabel() }}
        </button>
      </div>
    </app-form-dialog>
    <p-confirmdialog />
  `,
})
export class KioskFormDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly confirmationService = inject(ConfirmationService);

  readonly visible = model(false);
  readonly kiosk = input<MultimediaKiosk | null>(null);
  readonly saving = input(false);
  readonly save = output<MultimediaKioskRequest>();

  readonly form = this.fb.group({
    name: this.fb.control('', { validators: [Validators.required, Validators.maxLength(120)] }),
    description: this.fb.control('', { validators: [Validators.maxLength(500)] }),
    active: this.fb.control(true),
    allowsReservations: this.fb.control(true),
    color: this.fb.control('#7c3aed', { validators: [Validators.required] }),
  });

  protected readonly isEdit = computed(() => !!this.kiosk());
  protected readonly title = computed(() => (this.isEdit() ? 'Editar kiosco' : 'Nuevo kiosco'));
  protected readonly submitLabel = computed(() => (this.isEdit() ? 'Guardar cambios' : 'Crear kiosco'));

  constructor() {
    effect(() => {
      if (!this.visible()) return;
      const kiosk = this.kiosk();
      this.form.reset({
        name: kiosk?.name ?? '',
        description: kiosk?.description ?? '',
        active: kiosk?.active ?? true,
        allowsReservations: kiosk?.allowsReservations ?? true,
        color: kiosk?.color || '#7c3aed',
      });
    });
  }

  protected get nameInvalid(): boolean {
    return this.form.controls.name.invalid && this.form.controls.name.touched;
  }

  protected get colorPreview(): string {
    const value = this.form.controls.color.value || '#7c3aed';
    return value.startsWith('#') ? value : `#${value}`;
  }

  protected close(): void {
    this.visible.set(false);
  }

  protected onActiveToggle(event: ToggleSwitchChangeEvent): void {
    const control = this.form.controls.active;
    const desired = event.checked;
    control.setValue(!desired, { emitEvent: false });

    this.confirmationService.confirm({
      header: desired ? 'Activar kiosco' : 'Desactivar kiosco',
      message: desired
        ? '¿Estás seguro de que deseas activar este kiosco multimedia?'
        : '¿Estás seguro de que deseas desactivar este kiosco multimedia?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, confirmar',
      rejectLabel: 'Cancelar',
      accept: () => control.setValue(desired, { emitEvent: false }),
      reject: () => control.setValue(!desired, { emitEvent: false }),
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const rawColor = value.color || '#7c3aed';
    const withHash = rawColor.startsWith('#') ? rawColor : `#${rawColor}`;
    const color = withHash.length === 9 ? withHash.slice(0, 7) : withHash;
    this.save.emit({
      name: value.name.trim(),
      description: value.description.trim() || null,
      active: value.active,
      allowsReservations: value.allowsReservations,
      color,
    });
  }
}
