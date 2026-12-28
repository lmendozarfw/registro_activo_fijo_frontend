import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { leaveStatusLabel, leaveStatusSeverity } from '../../utils/leave.utils';

@Component({
  selector: 'app-leave-status-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TagModule],
  template: `<p-tag [value]="label()" [severity]="severity()" />`,
})
export class LeaveStatusTagComponent {
  readonly status = input.required<string>();
  protected readonly label = computed(() => leaveStatusLabel(this.status()));
  protected readonly severity = computed(() => leaveStatusSeverity(this.status()));
}
