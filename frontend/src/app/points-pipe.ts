import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'points',
})
export class PointsPipe implements PipeTransform {
  transform(points: number | null | undefined, streak: number = 0): string {
    if (!points) {
      return '0 pt';
    }
    const label = '+' + points + ' pts';
    return streak > 1 ? label + ' · série x' + streak : label;
  }
}
