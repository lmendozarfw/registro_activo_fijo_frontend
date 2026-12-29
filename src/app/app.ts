import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from 'primeng/toast';
import { LoaderComponent } from './shared/components/loader/loader.component';
import { StiModalComponent, StiToastComponent } from './shared/components/tips';

@Component({
  imports: [RouterOutlet, Toast, LoaderComponent, StiToastComponent, StiModalComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('activo_fijo');
}
