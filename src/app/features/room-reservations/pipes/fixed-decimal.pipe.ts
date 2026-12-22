import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'fixedDecimal', standalone: true })
export class FixedDecimalPipe implements PipeTransform {
  transform(value: number | null | undefined, digits = 1): string {
    return (value ?? 0).toFixed(digits);
  }
}
