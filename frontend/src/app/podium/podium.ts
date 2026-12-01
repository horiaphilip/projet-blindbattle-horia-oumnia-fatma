import { Component, Input } from '@angular/core';
import { Standing } from '../game';

@Component({
  selector: 'app-podium',
  imports: [],
  templateUrl: './podium.html',
  styleUrl: './podium.scss',
})
export class Podium {
  @Input() standings: Standing[] = [];

  public top(): Standing[] {
    return this.standings.slice(0, 3);
  }
}
