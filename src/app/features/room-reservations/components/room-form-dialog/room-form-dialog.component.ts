import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonDirective } from 'primeng/button';
import { ColorPickerModule } from 'primeng/colorpicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule, ToggleSwitchChangeEvent } from 'primeng/toggleswitch';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { FormLabelComponent } from '../../../../shared/components/form-label/form-label.component';
import { MeetingRoom, MeetingRoomRequest } from '../../models/room-reservations.model';
import { Popover, PopoverModule } from 'primeng/popover';
import { InputColorModule } from 'primeng/inputcolor';
import { PIcon } from '@primeicons/angular';

@Component({
  selector: 'app-room-form-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ButtonDirective,
    ColorPickerModule,
    InputNumberModule,
    InputText,
    TextareaModule,
    ToggleSwitchModule,
    FormDialogComponent,
    FormLabelComponent,
    Popover,
    PopoverModule,
    InputColorModule,
    PIcon,
    ConfirmDialog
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
              placeholder="Ej. Sala Ámbar"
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
                        <p-inputcolor-slider channel="alpha">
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
              class="w-full resize-none"
              placeholder="Describe el uso o equipamiento de la sala"
            ></textarea>
          </div>

          <div class="flex flex-col gap-1.5">
            <app-form-label required>Ubicación</app-form-label>
            <input
              pInputText
              formControlName="location"
              class="w-full"
              placeholder="Ej. Planta 2 · Ala norte"
              [invalid]="locationInvalid"
            />
            @if (locationInvalid) {
              <span class="text-xs text-rose-600">La ubicación es requerida.</span>
            }
          </div>

          <div class="flex flex-col gap-1.5">
            <app-form-label required>Capacidad</app-form-label>
            <p-inputnumber
              formControlName="capacity"
              [min]="1"
              [useGrouping]="false"
              [showButtons]="true"
              inputStyleClass="w-full"
              class="w-full"
              [invalid]="capacityInvalid"
            />
            @if (capacityInvalid) {
              <span class="text-xs text-rose-600">Ingresa una capacidad válida.</span>
            }
          </div>
          <div class="col-span-2 md:col-span-1 gap-3 rounded-lg border border-neutral-200 px-3 py-2">
            <label class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-neutral-700">Activa</span>
              <p-toggleswitch formControlName="active" (onChange)="onActiveToggle($event)" />
            </label>
          </div>
          <div class="col-span-2 md:col-span-1 gap-3 rounded-lg border border-neutral-200 px-3 py-2">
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
export class RoomFormDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly confirmationService = inject(ConfirmationService);

  readonly visible = model(false);
  readonly room = input<MeetingRoom | null>(null);
  readonly saving = input(false);
  readonly save = output<MeetingRoomRequest>();

  readonly form = this.fb.group({
    name: this.fb.control('', { validators: [Validators.required, Validators.maxLength(120)] }),
    description: this.fb.control(''),
    location: this.fb.control('', { validators: [Validators.required, Validators.maxLength(120)] }),
    capacity: this.fb.control(1, { validators: [Validators.required, Validators.min(1)] }),
    active: this.fb.control(true),
    allowsReservations: this.fb.control(true),
    color: this.fb.control('#f33a20', { validators: [Validators.required] }),
  });

  protected readonly isEdit = computed(() => !!this.room());
  protected readonly title = computed(() => (this.isEdit() ? 'Editar sala' : 'Nueva sala'));
  protected readonly submitLabel = computed(() => (this.isEdit() ? 'Guardar cambios' : 'Crear sala'));

  constructor() {
    effect(() => {
      if (!this.visible()) return;
      const room = this.room();
      this.form.reset({
        name: room?.name ?? '',
        description: room?.description ?? '',
        location: room?.location ?? '',
        capacity: room?.capacity ?? 1,
        active: room?.active ?? true,
        allowsReservations: room?.allowsReservations ?? true,
        color: room?.color || '#f33a20',
      });
    });
  }

  protected get nameInvalid(): boolean {
    return this.form.controls.name.invalid && this.form.controls.name.touched;
  }

  protected get locationInvalid(): boolean {
    return this.form.controls.location.invalid && this.form.controls.location.touched;
  }

  protected get capacityInvalid(): boolean {
    return this.form.controls.capacity.invalid && this.form.controls.capacity.touched;
  }

  protected get colorPreview(): string {
    const value = this.form.controls.color.value || '#f33a20';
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
      header: desired ? 'Activar sala' : 'Desactivar sala',
      message: desired
        ? '¿Estás seguro de que deseas activar esta sala de juntas?'
        : '¿Estás seguro de que deseas desactivar esta sala de juntas?',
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
    const color = value.color.startsWith('#') ? value.color : `#${value.color}`;
    this.save.emit({
      name: value.name.trim(),
      description: value.description.trim() || null,
      location: value.location.trim(),
      capacity: value.capacity,
      active: value.active,
      allowsReservations: value.allowsReservations,
      color,
    });
  }
}
