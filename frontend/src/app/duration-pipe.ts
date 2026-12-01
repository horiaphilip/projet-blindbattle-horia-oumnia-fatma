import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'duration',
})
export class DurationPipe implements PipeTransform {
  transform(seconds: number | null | undefined): string {
    const total = Math.max(0, Math.floor(seconds ?? 0));
    const rest = total % 60;
    return Math.floor(total / 60) + ':' + (rest < 10 ? '0' + rest : rest);
  }
}
