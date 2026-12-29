import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { StiModalComponent } from '../modal/sti-modal.component';
import { StiToastComponent } from '../toast/sti-toast.component';
import { SistemasTeInformaService } from '../sti.service';
import { STI_MOCK_POSTS } from './sti-mock-posts';

/** Panel de demostración: dispara el toast de cada ejemplo. En producción solo necesitas <sti-toast /> y <sti-modal />. */
@Component({
  selector: 'sti-demo',
  standalone: true,
  imports: [StiToastComponent, StiModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel" aria-labelledby="sti-demo-title">
      <h2 id="sti-demo-title">Demostración · Sistemas te informa</h2>
      <p>Simula una publicación del área de Sistemas. El aviso aparece en la esquina inferior derecha.</p>
      <div class="list">
        @for (p of sti.posts(); track p.id; let i = $index) {
          <button type="button" class="demo-btn" [attr.data-cat]="p.category" (click)="sti.notify(i)">
            <span>{{ p.categoryLabel }}</span><small>{{ p.id }}</small>
          </button>
        }
      </div>
      <p class="hint">Esc cierra · ← → navega · 1-5 califica</p>
    </section>

    <sti-toast />
    <sti-modal />
  `,
  styles: `
    .panel { display: flex; flex-direction: column; gap: 6px; max-width: 360px; padding: 20px; background: #fff; border: 1px solid #e0e2db; border-radius: 12px; font-family: 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace; color: #1c2433; }
    h2 { margin: 0; font-size: 16px; }
    p { margin: 0; color: #5b6577; font-size: 14px; line-height: 1.55; }
    .list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
    .demo-btn { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: 10px; border: 1px solid #e0e2db; background: #fafaf7; font: inherit; font-size: 14px; color: inherit; cursor: pointer; }
    .demo-btn:hover { border-color: #2f6feb; }
    .demo-btn small { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #5b6577; }
    .hint { margin-top: 8px; font-family: 'JetBrains Mono', monospace; font-size: 12px; }
  `,
})
export class StiDemoComponent implements OnInit {
  protected readonly sti = inject(SistemasTeInformaService);

  ngOnInit(): void {
    this.sti.setPosts(STI_MOCK_POSTS);
    setTimeout(() => this.sti.notify(1), 700);
  }
}
