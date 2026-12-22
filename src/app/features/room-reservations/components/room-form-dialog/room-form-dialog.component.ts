import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonDirective } from 'primeng/button';
import { ColorPickerModule } from 'primeng/colorpicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormDialogComponent } from '../../../../shared/components/form-dialog/form-dialog.component';
import { FormLabelComponent } from '../../../../shared/components/form-label/form-label.component';
import { MeetingRoom, MeetingRoomRequest } from '../../models/room-reservations.model';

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
  ],
  template: `
    <app-form-dialog [(visible)]="visible" [header]="title()" width="38rem">
      <form [formGroup]="form" class="flex flex-col gap-4" (ngSubmit)="submit()">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-1.5 sm:col-span-2">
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

          <div class="flex flex-col gap-1.5">
            <app-form-label required>Color</app-form-label>
            <div class="flex items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2">
              <p-colorpicker formControlName="color" appendTo="body" format="hex" />
              <span class="text-sm font-medium text-neutral-700">{{ colorPreview }}</span>
              <span class="ml-auto size-6 rounded-md border border-black/10" [style.background]="colorPreview"></span>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 rounded-lg border border-neutral-200 px-3 py-2">
            <label class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-neutral-700">Activa</span>
              <p-toggleswitch formControlName="active" />
            </label>
            <label class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-neutral-700">Permite reservar</span>
              <p-toggleswitch formControlName="allowsReservations" />
            </label>
          </div>
        </div>
      </form>

      <div dialog-footer class="flex justify-end gap-2">
        <button pButton type="button" severity="secondary" (click)="close()">Cancelar</button>
        <button pButton type="button" [loading]="saving()" [disabled]="saving()" (click)="submit()">
          {{ submitLabel() }}
        </button>
      </div>
    </app-form-dialog>
  `,
})
export class RoomFormDialogComponent {
  private readonly fb = inject(FormBuilder).nonNullable;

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
        active: room?.isActive ?? true,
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
